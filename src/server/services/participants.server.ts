import { MongoServerError, ObjectId } from 'mongodb'
import { DEFAULT_GENDER } from '#/lib/gender'
import type { Gender } from '#/lib/gender'
import { collections, DRAW_ID } from '../models.server'
import type { ParticipantDoc } from '../models.server'
import { hashSecret } from '../password.server'
import { recordAudit } from './audit.server'
import { ServiceError } from './errors'

/** Safe to show anyone, including signed-out visitors on the "who are you?" screen. */
export interface PublicParticipant {
  id: string
  name: string
  slug: string
  imageUrl: string | null
  gender: Gender
}

export interface AdminParticipant extends PublicParticipant {
  wishlist: string
  lockedUntil: string | null
}

export const toPublic = (doc: ParticipantDoc): PublicParticipant => ({
  id: doc._id.toHexString(),
  name: doc.name,
  slug: doc.slug,
  imageUrl: doc.imageUrl,
  gender: doc.gender ?? DEFAULT_GENDER,
})

const toAdmin = (doc: ParticipantDoc, now: Date): AdminParticipant => ({
  ...toPublic(doc),
  wishlist: doc.wishlist,
  lockedUntil:
    doc.lockedUntil && doc.lockedUntil > now
      ? doc.lockedUntil.toISOString()
      : null,
})

export function slugify(name: string): string {
  return (
    name
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'member'
  )
}

const isDuplicateKey = (error: unknown) =>
  error instanceof MongoServerError && error.code === 11000

/** Adding or removing members would invalidate an open draw's snapshot. */
async function assertMemberListEditable(): Promise<void> {
  const { draws } = await collections()
  const draw = await draws.findOne(
    { _id: DRAW_ID },
    { projection: { status: 1 } },
  )
  if (draw && draw.status !== 'setup') {
    throw new ServiceError(
      'draw-locked',
      'The draw has started. Reset it before adding or removing members.',
    )
  }
}

export async function listPublicParticipants(): Promise<
  Array<PublicParticipant>
> {
  const { participants } = await collections()
  const docs = await participants.find().sort({ name: 1 }).toArray()
  return docs.map(toPublic)
}

export async function listAdminParticipants(
  now: Date = new Date(),
): Promise<Array<AdminParticipant>> {
  const { participants } = await collections()
  const docs = await participants.find().sort({ name: 1 }).toArray()
  return docs.map((doc) => toAdmin(doc, now))
}

export async function createParticipant(input: {
  name: string
  pin: string
  imageUrl: string | null
  gender: Gender
  wishlist: string
}): Promise<PublicParticipant> {
  await assertMemberListEditable()
  const { participants } = await collections()
  const now = new Date()
  const doc: ParticipantDoc = {
    _id: new ObjectId(),
    name: input.name,
    slug: slugify(input.name),
    imageUrl: input.imageUrl,
    gender: input.gender,
    pinHash: await hashSecret(input.pin),
    sessionVersion: 0,
    wishlist: input.wishlist,
    failedPinAttempts: 0,
    lockedUntil: null,
    createdAt: now,
    updatedAt: now,
  }
  try {
    await participants.insertOne(doc)
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw new ServiceError(
        'name-taken',
        `There's already a member called ${input.name}.`,
      )
    }
    throw error
  }
  await recordAudit({ kind: 'admin' }, 'participant.created', {
    name: doc.name,
  })
  return toPublic(doc)
}

export async function updateParticipant(
  id: string,
  input: {
    name: string
    imageUrl: string | null
    gender: Gender
    wishlist: string
  },
): Promise<{
  participant: PublicParticipant
  /** The photo this edit replaced, so the caller can delete it from storage. */
  replacedImageUrl: string | null
}> {
  const { participants } = await collections()
  let before: ParticipantDoc | null
  try {
    before = await participants.findOneAndUpdate(
      { _id: new ObjectId(id) },
      {
        $set: {
          name: input.name,
          slug: slugify(input.name),
          imageUrl: input.imageUrl,
          gender: input.gender,
          wishlist: input.wishlist,
          updatedAt: new Date(),
        },
      },
      { returnDocument: 'before' },
    )
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw new ServiceError(
        'name-taken',
        `There's already a member called ${input.name}.`,
      )
    }
    throw error
  }
  if (!before) throw new ServiceError('not-found', 'Member not found.')
  const updated: ParticipantDoc = {
    ...before,
    name: input.name,
    slug: slugify(input.name),
    imageUrl: input.imageUrl,
    gender: input.gender,
    wishlist: input.wishlist,
  }
  await recordAudit({ kind: 'admin' }, 'participant.updated', {
    name: updated.name,
  })
  return {
    participant: toPublic(updated),
    replacedImageUrl:
      before.imageUrl !== input.imageUrl ? before.imageUrl : null,
  }
}

/** Returns the deleted member's photo URL so the caller can remove it from storage. */
export async function deleteParticipant(
  id: string,
): Promise<{ imageUrl: string | null }> {
  await assertMemberListEditable()
  const { participants } = await collections()
  const deleted = await participants.findOneAndDelete({ _id: new ObjectId(id) })
  if (!deleted) throw new ServiceError('not-found', 'Member not found.')
  await recordAudit({ kind: 'admin' }, 'participant.deleted', {
    name: deleted.name,
  })
  return { imageUrl: deleted.imageUrl }
}

/** Sets a new PIN, clears any lockout and signs the member out everywhere. */
export async function resetParticipantPin(
  id: string,
  pin: string,
): Promise<void> {
  const { participants } = await collections()
  const updated = await participants.findOneAndUpdate(
    { _id: new ObjectId(id) },
    {
      $set: {
        pinHash: await hashSecret(pin),
        failedPinAttempts: 0,
        lockedUntil: null,
        updatedAt: new Date(),
      },
      $inc: { sessionVersion: 1 },
    },
  )
  if (!updated) throw new ServiceError('not-found', 'Member not found.')
  await recordAudit({ kind: 'admin' }, 'participant.pin_reset', {
    name: updated.name,
  })
}

/** Members edit their own wishlist; the person who drew them sees it. */
export async function updateOwnWishlist(
  participantId: string,
  wishlist: string,
): Promise<void> {
  const { participants } = await collections()
  const result = await participants.updateOne(
    { _id: new ObjectId(participantId) },
    { $set: { wishlist, updatedAt: new Date() } },
  )
  if (result.matchedCount === 0)
    throw new ServiceError('not-found', 'Member not found.')
}
