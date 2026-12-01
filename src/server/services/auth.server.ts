import { createHash, timingSafeEqual } from 'node:crypto'
import { ObjectId } from 'mongodb'
import { env } from '../env.server'
import { collections } from '../models.server'
import { hashSecret, verifySecret } from '../password.server'
import type { SessionPayload } from '../auth/token'
import { recordAudit } from './audit.server'
import { toPublic } from './participants.server'
import type { PublicParticipant } from './participants.server'

export const MAX_PIN_ATTEMPTS = 5
export const PIN_LOCK_MS = 15 * 60 * 1000

let dummyHash: Promise<string> | undefined
/** Verifying against a throwaway hash keeps "no such member" as slow as "wrong PIN". */
const getDummyHash = () => (dummyHash ??= hashSecret('not-a-real-pin'))

export type MemberLoginResult =
  | { ok: true; participant: PublicParticipant; sessionVersion: number }
  | { ok: false; reason: 'invalid' }
  | { ok: false; reason: 'locked'; retryAfterMs: number }

export async function verifyMemberPin(
  slug: string,
  pin: string,
  now: Date = new Date(),
  successAction:
    'participant.login' | 'participant.unlocked' = 'participant.login',
): Promise<MemberLoginResult> {
  const { participants } = await collections()
  const doc = await participants.findOne({ slug })

  if (!doc) {
    await verifySecret(pin, await getDummyHash())
    return { ok: false, reason: 'invalid' }
  }

  if (doc.lockedUntil && doc.lockedUntil > now) {
    return {
      ok: false,
      reason: 'locked',
      retryAfterMs: doc.lockedUntil.getTime() - now.getTime(),
    }
  }

  const actor = {
    kind: 'participant' as const,
    participantId: doc._id,
    name: doc.name,
  }

  if (await verifySecret(pin, doc.pinHash)) {
    await participants.updateOne(
      { _id: doc._id },
      { $set: { failedPinAttempts: 0, lockedUntil: null } },
    )
    await recordAudit(actor, successAction, {}, now)
    return {
      ok: true,
      participant: toPublic(doc),
      sessionVersion: doc.sessionVersion,
    }
  }

  // Atomic increment-and-maybe-lock, so parallel guesses can't skip the lock.
  // Once at the limit, every later miss re-locks: one guess per lock window.
  const lockUntil = new Date(now.getTime() + PIN_LOCK_MS)
  const after = await participants.findOneAndUpdate(
    { _id: doc._id },
    [
      { $set: { failedPinAttempts: { $add: ['$failedPinAttempts', 1] } } },
      {
        $set: {
          lockedUntil: {
            $cond: [
              { $gte: ['$failedPinAttempts', MAX_PIN_ATTEMPTS] },
              lockUntil,
              '$lockedUntil',
            ],
          },
        },
      },
    ],
    { returnDocument: 'after' },
  )

  if (after?.lockedUntil && after.lockedUntil > now) {
    await recordAudit(actor, 'participant.locked', {}, now)
    return { ok: false, reason: 'locked', retryAfterMs: PIN_LOCK_MS }
  }
  await recordAudit(actor, 'participant.login_failed', {}, now)
  return { ok: false, reason: 'invalid' }
}

/** Returns the member for a verified token, or null if they were deleted or their PIN reset. */
export async function resolveMemberSession(
  payload: SessionPayload,
): Promise<PublicParticipant | null> {
  if (payload.kind !== 'member' || !ObjectId.isValid(payload.sub)) return null
  const { participants } = await collections()
  const doc = await participants.findOne({ _id: new ObjectId(payload.sub) })
  if (!doc || String(doc.sessionVersion) !== payload.ver) return null
  return toPublic(doc)
}

/** Changing the admin email or password invalidates existing admin sessions. */
export const adminSessionVersion = (): string =>
  createHash('sha256')
    .update(`${env.ADMIN_EMAIL.toLowerCase()}:${env.ADMIN_PASSWORD_HASH}`)
    .digest('hex')
    .slice(0, 16)

function safeEqual(a: string, b: string): boolean {
  const left = createHash('sha256').update(a).digest()
  const right = createHash('sha256').update(b).digest()
  return timingSafeEqual(left, right)
}

export async function verifyAdminCredentials(
  email: string,
  password: string,
): Promise<boolean> {
  const emailOk = safeEqual(
    email.trim().toLowerCase(),
    env.ADMIN_EMAIL.toLowerCase(),
  )
  // Always run the hash check so a wrong email isn't faster than a wrong password.
  const passwordOk = await verifySecret(password, env.ADMIN_PASSWORD_HASH)
  const ok = emailOk && passwordOk
  await recordAudit(
    { kind: 'admin' },
    ok ? 'admin.login' : 'admin.login_failed',
  )
  return ok
}

export function isValidAdminSession(payload: SessionPayload): boolean {
  return (
    payload.kind === 'admin' &&
    payload.sub === 'admin' &&
    payload.ver === adminSessionVersion()
  )
}
