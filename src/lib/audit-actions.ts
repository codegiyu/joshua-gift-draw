/** Shared by the server (audit log) and the admin UI (filters). */
export const AUDIT_ACTIONS = [
  'admin.login',
  'admin.login_failed',
  'admin.logout',
  'participant.login',
  'participant.login_failed',
  'participant.unlocked',
  'participant.locked',
  'participant.created',
  'participant.updated',
  'participant.deleted',
  'participant.pin_reset',
  'draw.opened',
  'draw.closed',
  'draw.reset',
  'draw.picked',
  'draw.revealed',
  'draw.unrevealed',
  'draw.matchups_viewed',
  'draw.gift_day_set',
] as const

export type AuditAction = (typeof AUDIT_ACTIONS)[number]
