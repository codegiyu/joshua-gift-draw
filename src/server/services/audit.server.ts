import { ObjectId } from 'mongodb'
import type { Filter } from 'mongodb'
import { collections } from '../models.server'
import type { AuditAction, AuditActor, AuditLogDoc } from '../models.server'

export async function recordAudit(
  actor: AuditActor,
  action: AuditAction,
  details: AuditLogDoc['details'] = {},
  at: Date = new Date(),
): Promise<void> {
  const { auditLog } = await collections()
  await auditLog.insertOne({ _id: new ObjectId(), at, actor, action, details })
}

export interface AuditEntry {
  id: string
  at: string
  action: AuditAction
  actor: { kind: AuditActor['kind']; name: string | null }
  details: AuditLogDoc['details']
}

const toEntry = (doc: AuditLogDoc): AuditEntry => ({
  id: doc._id.toHexString(),
  at: doc.at.toISOString(),
  action: doc.action,
  actor: {
    kind: doc.actor.kind,
    name: doc.actor.kind === 'participant' ? doc.actor.name : null,
  },
  details: doc.details,
})

/** Newest first. `before` is an entry id, for "load more" paging. */
export async function listAudit(options: {
  limit: number
  before?: string
  actions?: Array<AuditAction>
}): Promise<Array<AuditEntry>> {
  const { auditLog } = await collections()
  const filter: Filter<AuditLogDoc> = {}
  if (options.actions?.length) filter.action = { $in: options.actions }
  if (options.before) filter._id = { $lt: new ObjectId(options.before) }
  const docs = await auditLog
    .find(filter)
    .sort({ _id: -1 })
    .limit(Math.min(Math.max(options.limit, 1), 100))
    .toArray()
  return docs.map(toEntry)
}
