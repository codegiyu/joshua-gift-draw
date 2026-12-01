import type { AuditAction } from './audit-actions'

export type AuditFilter = 'all' | 'signins' | 'members' | 'draw' | 'peeks'

export const AUDIT_FILTERS: Record<
  AuditFilter,
  { label: string; actions?: Array<AuditAction> }
> = {
  all: { label: 'Everything' },
  signins: {
    label: 'Sign-ins',
    actions: [
      'admin.login',
      'admin.login_failed',
      'admin.logout',
      'participant.login',
      'participant.login_failed',
      'participant.unlocked',
      'participant.locked',
    ],
  },
  members: {
    label: 'Members',
    actions: [
      'participant.created',
      'participant.updated',
      'participant.deleted',
      'participant.pin_reset',
    ],
  },
  draw: {
    label: 'Draw',
    actions: [
      'draw.opened',
      'draw.closed',
      'draw.reset',
      'draw.picked',
      'draw.revealed',
      'draw.unrevealed',
      'draw.gift_day_set',
    ],
  },
  peeks: { label: 'Peeks', actions: ['draw.matchups_viewed'] },
}

export type AuditTone = 'neutral' | 'good' | 'warn' | 'alert'

interface Describable {
  action: AuditAction
  actor: { kind: 'admin' | 'participant' | 'system'; name: string | null }
  details: Record<string, string | number | boolean | null>
}

const str = (value: unknown) => (typeof value === 'string' ? value : '')

/** One plain-English line per entry, plus a tone for its marker. */
export function describeAudit(entry: Describable): {
  text: string
  tone: AuditTone
} {
  const who = entry.actor.name ?? 'Someone'
  const d = entry.details
  switch (entry.action) {
    case 'admin.login':
      return { text: 'Admin signed in', tone: 'neutral' }
    case 'admin.login_failed':
      return { text: 'Failed admin sign-in', tone: 'alert' }
    case 'admin.logout':
      return { text: 'Admin signed out', tone: 'neutral' }
    case 'participant.login':
      return { text: `${who} signed in`, tone: 'neutral' }
    case 'participant.unlocked':
      return { text: `${who} entered their PIN again`, tone: 'neutral' }
    case 'participant.login_failed':
      return { text: `Wrong PIN for ${who}`, tone: 'warn' }
    case 'participant.locked':
      return {
        text: `${who} locked out after too many wrong PINs`,
        tone: 'alert',
      }
    case 'participant.created':
      return { text: `Added ${str(d.name)}`, tone: 'neutral' }
    case 'participant.updated':
      return { text: `Edited ${str(d.name)}`, tone: 'neutral' }
    case 'participant.deleted':
      return { text: `Removed ${str(d.name)}`, tone: 'warn' }
    case 'participant.pin_reset':
      return { text: `New PIN set for ${str(d.name)}`, tone: 'neutral' }
    case 'draw.opened':
      return {
        text: `Draw opened with ${String(d.participants ?? '')} members`,
        tone: 'good',
      }
    case 'draw.closed':
      return {
        text:
          d.reason === 'everyone drew'
            ? 'Everyone has drawn; draw closed'
            : 'Draw paused',
        tone: d.reason === 'everyone drew' ? 'good' : 'neutral',
      }
    case 'draw.reset':
      return {
        text: `Draw reset (${String(d.clearedPicks ?? 0)} ${d.clearedPicks === 1 ? 'pick' : 'picks'} cleared)`,
        tone: 'alert',
      }
    case 'draw.picked':
      return { text: `${who} drew a slip`, tone: 'good' }
    case 'draw.revealed':
      return {
        text:
          d.reason === 'gift day'
            ? 'Revealed automatically on gift day'
            : 'Admin revealed the draw',
        tone: 'good',
      }
    case 'draw.unrevealed':
      return { text: 'Reveal hidden again', tone: 'warn' }
    case 'draw.matchups_viewed':
      return { text: 'Admin opened the sealed matchups', tone: 'alert' }
    case 'draw.gift_day_set':
      return {
        text: d.giftDayAt ? 'Gift day changed' : 'Gift day cleared',
        tone: 'neutral',
      }
  }
}
