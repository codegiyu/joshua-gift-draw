import type { Collection, Db, ObjectId } from 'mongodb'
import { getDb } from './db.server'
import type { DrawStatus } from './draw/status'
import type { AuditAction } from '#/lib/audit-actions'
import type { Gender } from '#/lib/gender'

export type { AuditAction, DrawStatus }

export interface ParticipantDoc {
  _id: ObjectId
  name: string
  /** URL-safe, unique. Sent by the sign-in form to identify the member. */
  slug: string
  imageUrl: string | null
  /** Absent on members saved before genders existed; see DEFAULT_GENDER. */
  gender?: Gender
  /** scrypt hash of the member's PIN, set by the admin. */
  pinHash: string
  /** Bumped on PIN reset, which signs out every existing session for this member. */
  sessionVersion: number
  wishlist: string
  failedPinAttempts: number
  lockedUntil: Date | null
  createdAt: Date
  updatedAt: Date
}

export interface AssignmentDoc {
  giverId: ObjectId
  recipientId: ObjectId
  at: Date
}

/** The whole draw lives in one document so each pick is one atomic, version-checked update. */
export interface DrawDoc {
  _id: typeof DRAW_ID
  status: DrawStatus
  /** Snapshot taken when the draw opens; edits to the member list are blocked until reset. */
  participantIds: Array<ObjectId>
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

interface Collections {
  participants: Collection<ParticipantDoc>
  draws: Collection<DrawDoc>
  auditLog: Collection<AuditLogDoc>
}

const fromDb = (db: Db): Collections => ({
  participants: db.collection<ParticipantDoc>('participants'),
  draws: db.collection<DrawDoc>('draws'),
  auditLog: db.collection<AuditLogDoc>('auditLog'),
})

let indexesReady: Promise<void> | undefined

/** Idempotent; runs once per process before the first query. */
function ensureIndexes(db: Db): Promise<void> {
  indexesReady ??= (async () => {
    const { participants, auditLog } = fromDb(db)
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

export async function collections(): Promise<Collections> {
  const db = await getDb()
  await ensureIndexes(db)
  return fromDb(db)
}
