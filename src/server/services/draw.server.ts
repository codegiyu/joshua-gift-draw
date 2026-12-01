import { ObjectId } from 'mongodb'
import { pickRecipient } from '../draw/engine'
import type { Rng } from '../draw/engine'
import { secureRng } from '../draw/secure-rng'
import { shouldAutoReveal } from '../draw/status'
import { collections, DRAW_ID } from '../models.server'
import type { DrawDoc, DrawStatus, ParticipantDoc } from '../models.server'
import { recordAudit } from './audit.server'
import { ServiceError } from './errors'
import { toPublic } from './participants.server'
import type { PublicParticipant } from './participants.server'

const MIN_PARTICIPANTS = 3
const PICK_RETRIES = 12

const emptyDraw = (now: Date): Omit<DrawDoc, '_id'> => ({
  status: 'setup',
  participantIds: [],
  assignments: [],
  giftDayAt: null,
  revealedAt: null,
  version: 0,
  updatedAt: now,
})

async function getOrCreateDraw(now: Date): Promise<DrawDoc> {
  const { draws } = await collections()
  const draw = await draws.findOneAndUpdate(
    { _id: DRAW_ID },
    { $setOnInsert: emptyDraw(now) },
    { upsert: true, returnDocument: 'after' },
  )
  if (!draw) throw new Error('Draw document missing after upsert')
  return draw
}

/**
 * Loads the draw, flipping it to `revealed` the first time it's read on or
 * after gift day. The version filter makes sure only one request logs it.
 */
export async function loadDraw(now: Date = new Date()): Promise<DrawDoc> {
  const draw = await getOrCreateDraw(now)
  if (!shouldAutoReveal(draw, now)) return draw

  const { draws } = await collections()
  const revealed = await draws.findOneAndUpdate(
    { _id: DRAW_ID, version: draw.version },
    {
      $set: { status: 'revealed', revealedAt: now, updatedAt: now },
      $inc: { version: 1 },
    },
    { returnDocument: 'after' },
  )
  if (revealed) {
    await recordAudit(
      { kind: 'system' },
      'draw.revealed',
      { reason: 'gift day' },
      now,
    )
    return revealed
  }
  return getOrCreateDraw(now) // someone else changed it first; reread
}

/** Version-checked write. Throws `busy` if the draw changed underneath us. */
async function updateDraw(
  draw: DrawDoc,
  set: Partial<Omit<DrawDoc, '_id' | 'version'>>,
  now: Date,
): Promise<DrawDoc> {
  const { draws } = await collections()
  const updated = await draws.findOneAndUpdate(
    { _id: DRAW_ID, version: draw.version },
    { $set: { ...set, updatedAt: now }, $inc: { version: 1 } },
    { returnDocument: 'after' },
  )
  if (!updated) {
    throw new ServiceError('busy', 'The draw just changed. Please try again.')
  }
  return updated
}

// ── Admin controls ──────────────────────────────────────────────────────────

export async function openDraw(now: Date = new Date()): Promise<DrawDoc> {
  const draw = await loadDraw(now)
  if (draw.status === 'open') return draw
  if (draw.status === 'revealed') {
    throw new ServiceError(
      'invalid-state',
      'The draw has already been revealed.',
    )
  }

  let participantIds = draw.participantIds
  if (draw.status === 'setup') {
    const { participants } = await collections()
    const docs = await participants
      .find({}, { projection: { _id: 1 } })
      .toArray()
    if (docs.length < MIN_PARTICIPANTS) {
      throw new ServiceError(
        'not-enough-participants',
        `Add at least ${MIN_PARTICIPANTS} members before opening the draw.`,
      )
    }
    participantIds = docs.map((d) => d._id)
  }

  const opened = await updateDraw(draw, { status: 'open', participantIds }, now)
  await recordAudit({ kind: 'admin' }, 'draw.opened', {
    participants: participantIds.length,
  })
  return opened
}

export async function closeDraw(now: Date = new Date()): Promise<DrawDoc> {
  const draw = await loadDraw(now)
  if (draw.status !== 'open') {
    throw new ServiceError('invalid-state', 'Only an open draw can be closed.')
  }
  const closed = await updateDraw(draw, { status: 'closed' }, now)
  await recordAudit({ kind: 'admin' }, 'draw.closed', { reason: 'admin' })
  return closed
}

/** Wipes every pick and unlocks the member list. Gift day is kept. */
export async function resetDraw(now: Date = new Date()): Promise<DrawDoc> {
  const draw = await loadDraw(now)
  const reset = await updateDraw(
    draw,
    { status: 'setup', participantIds: [], assignments: [], revealedAt: null },
    now,
  )
  await recordAudit({ kind: 'admin' }, 'draw.reset', {
    clearedPicks: draw.assignments.length,
  })
  return reset
}

export async function setGiftDay(
  giftDayAt: Date | null,
  now: Date = new Date(),
): Promise<DrawDoc> {
  const draw = await loadDraw(now)
  await updateDraw(draw, { giftDayAt }, now)
  await recordAudit({ kind: 'admin' }, 'draw.gift_day_set', {
    giftDayAt: giftDayAt ? giftDayAt.toISOString() : null,
  })
  // Reload so a gift day set in the past triggers the reveal straight away.
  return loadDraw(now)
}

export async function setRevealed(
  revealed: boolean,
  now: Date = new Date(),
): Promise<DrawDoc> {
  const draw = await loadDraw(now)

  if (revealed) {
    if (draw.status === 'revealed') return draw
    if (draw.status === 'setup') {
      throw new ServiceError(
        'invalid-state',
        'Open the draw before revealing it.',
      )
    }
    const updated = await updateDraw(
      draw,
      { status: 'revealed', revealedAt: now },
      now,
    )
    await recordAudit({ kind: 'admin' }, 'draw.revealed', { reason: 'admin' })
    return updated
  }

  if (draw.status !== 'revealed') return draw
  if (draw.giftDayAt && now >= draw.giftDayAt) {
    throw new ServiceError(
      'invalid-state',
      'Gift day has passed, so the reveal would switch straight back on. Move the gift day first.',
    )
  }
  const allDrawn = draw.assignments.length === draw.participantIds.length
  const updated = await updateDraw(
    draw,
    { status: allDrawn ? 'closed' : 'open', revealedAt: null },
    now,
  )
  await recordAudit({ kind: 'admin' }, 'draw.unrevealed')
  return updated
}

// ── Member actions ──────────────────────────────────────────────────────────

export interface Giftee extends PublicParticipant {
  wishlist: string
}

export type PickOutcome =
  | { ok: true; giftee: Giftee; alreadyDrawn: boolean }
  | {
      ok: false
      reason: 'draw-not-open' | 'not-in-draw' | 'no-valid-recipient' | 'busy'
    }

async function findParticipant(id: ObjectId): Promise<ParticipantDoc> {
  const { participants } = await collections()
  const doc = await participants.findOne({ _id: id })
  if (!doc) throw new Error(`Participant ${id.toHexString()} missing from draw`)
  return doc
}

const toGiftee = (doc: ParticipantDoc): Giftee => ({
  ...toPublic(doc),
  wishlist: doc.wishlist,
})

/**
 * Draws a giftee for the member. Safe under concurrency: each attempt is a
 * version-checked push, and losers re-read and draw again from fresh state.
 */
export async function performPick(
  participantId: string,
  rng: Rng = secureRng,
  now: Date = new Date(),
): Promise<PickOutcome> {
  const giverId = new ObjectId(participantId)

  for (let attempt = 0; attempt < PICK_RETRIES; attempt++) {
    const draw = await loadDraw(now)

    const existing = draw.assignments.find((a) => a.giverId.equals(giverId))
    if (existing) {
      return {
        ok: true,
        giftee: toGiftee(await findParticipant(existing.recipientId)),
        alreadyDrawn: true,
      }
    }
    if (draw.status !== 'open') return { ok: false, reason: 'draw-not-open' }

    const result = pickRecipient(
      {
        participantIds: draw.participantIds.map((id) => id.toHexString()),
        assignments: draw.assignments.map((a) => ({
          giverId: a.giverId.toHexString(),
          recipientId: a.recipientId.toHexString(),
        })),
      },
      participantId,
      rng,
    )
    if (!result.ok) {
      return {
        ok: false,
        reason:
          result.reason === 'no-valid-recipient'
            ? 'no-valid-recipient'
            : 'not-in-draw',
      }
    }

    const recipientId = new ObjectId(result.assignment.recipientId)
    const allDrawn = draw.assignments.length + 1 === draw.participantIds.length
    const { draws } = await collections()
    const pushed = await draws.updateOne(
      { _id: DRAW_ID, version: draw.version, status: 'open' },
      {
        $push: { assignments: { giverId, recipientId, at: now } },
        $set: {
          updatedAt: now,
          ...(allDrawn ? { status: 'closed' as const } : {}),
        },
        $inc: { version: 1 },
      },
    )

    if (pushed.modifiedCount === 1) {
      const giver = await findParticipant(giverId)
      // Deliberately records only that a pick happened, never the recipient.
      await recordAudit(
        { kind: 'participant', participantId: giverId, name: giver.name },
        'draw.picked',
        {},
        now,
      )
      if (allDrawn) {
        await recordAudit(
          { kind: 'system' },
          'draw.closed',
          { reason: 'everyone drew' },
          now,
        )
      }
      return {
        ok: true,
        giftee: toGiftee(await findParticipant(recipientId)),
        alreadyDrawn: false,
      }
    }

    // Lost the race: back off briefly with jitter, then retry on fresh state.
    await new Promise((resolve) => setTimeout(resolve, 5 + Math.random() * 20))
  }

  return { ok: false, reason: 'busy' }
}

export interface MemberView {
  status: DrawStatus
  giftDayAt: string | null
  progress: { drawn: number; total: number }
  me: PublicParticipant & { wishlist: string }
  /** Whether I have a match. Who it is comes only from openMatch. */
  hasDrawn: boolean
  /** Who's buying for me. Null until the reveal. */
  gifter: PublicParticipant | null
}

/** Everything the member's screens need, scoped to that one member. */
export async function getMemberView(
  participantId: string,
  now: Date = new Date(),
): Promise<MemberView> {
  const id = new ObjectId(participantId)
  const draw = await loadDraw(now)
  const me = await findParticipant(id)

  const mine = draw.assignments.find((a) => a.giverId.equals(id))
  const forMe =
    draw.status === 'revealed'
      ? draw.assignments.find((a) => a.recipientId.equals(id))
      : undefined

  return {
    status: draw.status,
    giftDayAt: draw.giftDayAt ? draw.giftDayAt.toISOString() : null,
    progress: {
      drawn: draw.assignments.length,
      total: draw.participantIds.length,
    },
    me: { ...toPublic(me), wishlist: me.wishlist },
    hasDrawn: mine !== undefined,
    gifter: forMe ? toPublic(await findParticipant(forMe.giverId)) : null,
  }
}

// ── Behind the PIN ──────────────────────────────────────────────────────────

/** The member's own match, or null if they haven't drawn. Not PIN-checked. */
export async function getMyGiftee(
  participantId: string,
  now: Date = new Date(),
): Promise<Giftee | null> {
  const id = new ObjectId(participantId)
  const draw = await loadDraw(now)
  const mine = draw.assignments.find((a) => a.giverId.equals(id))
  return mine ? toGiftee(await findParticipant(mine.recipientId)) : null
}

export type OpenMatchOutcome =
  | { ok: true; giftee: Giftee }
  | { ok: false; reason: 'pin-required' | 'not-drawn' }

export async function openMatch(
  participantId: string,
  pinFresh: boolean,
): Promise<OpenMatchOutcome> {
  if (!pinFresh) return { ok: false, reason: 'pin-required' }
  const giftee = await getMyGiftee(participantId)
  return giftee ? { ok: true, giftee } : { ok: false, reason: 'not-drawn' }
}

/**
 * Drawing needs a recent PIN too: performPick returns an existing match, so
 * without this it would be a way round the lock.
 */
export async function pickWithPin(
  participantId: string,
  pinFresh: boolean,
  rng: Rng = secureRng,
  now: Date = new Date(),
): Promise<PickOutcome | { ok: false; reason: 'pin-required' }> {
  if (!pinFresh) return { ok: false, reason: 'pin-required' }
  return performPick(participantId, rng, now)
}

/** Public, signed-out info: enough for the countdown and progress, nothing more. */
export async function getPublicDrawInfo(now: Date = new Date()): Promise<{
  status: DrawStatus
  giftDayAt: string | null
  progress: { drawn: number; total: number }
}> {
  const draw = await loadDraw(now)
  return {
    status: draw.status,
    giftDayAt: draw.giftDayAt ? draw.giftDayAt.toISOString() : null,
    progress: {
      drawn: draw.assignments.length,
      total: draw.participantIds.length,
    },
  }
}

export interface AdminDrawSummary {
  status: DrawStatus
  giftDayAt: string | null
  revealedAt: string | null
  progress: { drawn: number; total: number }
}

export async function getAdminDrawSummary(
  now: Date = new Date(),
): Promise<AdminDrawSummary> {
  const draw = await loadDraw(now)
  return {
    status: draw.status,
    giftDayAt: draw.giftDayAt ? draw.giftDayAt.toISOString() : null,
    revealedAt: draw.revealedAt ? draw.revealedAt.toISOString() : null,
    progress: {
      drawn: draw.assignments.length,
      total: draw.participantIds.length,
    },
  }
}

/** The secret list. Every call is written to the audit log. */
export async function getMatchups(): Promise<
  Array<{ giver: PublicParticipant; recipient: PublicParticipant; at: string }>
> {
  const draw = await loadDraw()
  const { participants } = await collections()
  const docs = await participants
    .find({ _id: { $in: draw.participantIds } })
    .toArray()
  const byId = new Map(docs.map((d) => [d._id.toHexString(), toPublic(d)]))

  await recordAudit({ kind: 'admin' }, 'draw.matchups_viewed', {
    pairs: draw.assignments.length,
  })

  return draw.assignments.flatMap((a) => {
    const giver = byId.get(a.giverId.toHexString())
    const recipient = byId.get(a.recipientId.toHexString())
    return giver && recipient
      ? [{ giver, recipient, at: a.at.toISOString() }]
      : []
  })
}
