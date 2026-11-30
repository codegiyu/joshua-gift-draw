import type { Collection, ObjectId } from 'mongodb'
import { getDb } from './db.server'

export interface ParticipantDoc {
  _id: ObjectId
  name: string
  /** URL-safe, unique. Used in routes and as a stable display key. */
  slug: string
  imageUrl: string | null
  /** scrypt hash of the member's PIN, set by the admin. */
  pinHash: string
  wishlist: string
  failedPinAttempts: number
  lockedUntil: Date | null
  createdAt: Date
  updatedAt: Date
}

export type DrawStatus = 'setup' | 'open' | 'closed' | 'revealed'

export interface AssignmentDoc {
  giverId: ObjectId
  recipientId: ObjectId
  at: Date
}

/** The whole draw lives in one document so each pick is one atomic, version-checked update. */
export interface DrawDoc {
  _id: typeof DRAW_ID
  status: DrawStatus
  assignments: Array<AssignmentDoc>
  giftDayAt: Date | null
  revealedAt: Date | null
  /** Incremented on every write; updates filter on it (optimistic locking). */
  version: number
  updatedAt: Date
}

export const DRAW_ID = 'current' as const

export type AuditActor =
  | { kind: 'admin' }
  | { kind: 'participant'; participantId: ObjectId; name: string }
  | { kind: 'system' }

export type AuditAction =
  | 'admin.login'
  | 'admin.login_failed'
  | 'admin.logout'
  | 'participant.login'
  | 'participant.login_failed'
  | 'participant.locked'
  | 'participant.created'
  | 'participant.updated'
  | 'participant.deleted'
  | 'participant.pin_reset'
  | 'draw.opened'
  | 'draw.closed'
  | 'draw.reset'
  | 'draw.picked'
  | 'draw.revealed'
  | 'draw.unrevealed'
  | 'draw.matchups_viewed'
  | 'draw.gift_day_set'

/**
 * Append-only. `details` must never contain who drew whom: that would copy the
 * secret into a second place.
 */
export interface AuditLogDoc {
  _id: ObjectId
  at: Date
  actor: AuditActor
  action: AuditAction
  details: Record<string, string | number | boolean | null>
}

export async function collections(): Promise<{
  participants: Collection<ParticipantDoc>
  draws: Collection<DrawDoc>
  auditLog: Collection<AuditLogDoc>
}> {
  const db = await getDb()
  return {
    participants: db.collection<ParticipantDoc>('participants'),
    draws: db.collection<DrawDoc>('draws'),
    auditLog: db.collection<AuditLogDoc>('auditLog'),
  }
}

let indexesReady: Promise<void> | undefined

/** Idempotent; safe to call on every cold start. */
export function ensureIndexes(): Promise<void> {
  indexesReady ??= (async () => {
    const { participants, auditLog } = await collections()
    await Promise.all([
      participants.createIndex({ slug: 1 }, { unique: true }),
      auditLog.createIndex({ at: -1 }),
      auditLog.createIndex({ action: 1, at: -1 }),
    ])
  })().catch((error: unknown) => {
    indexesReady = undefined
    throw error
  })
  return indexesReady
}
