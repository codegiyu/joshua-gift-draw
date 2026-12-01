import { describe, expect, it } from 'vitest'
import { AUDIT_ACTIONS } from './audit-actions'
import { AUDIT_FILTERS, describeAudit } from './audit-describe'

describe('describeAudit', () => {
  it('has a sentence for every audit action', () => {
    for (const action of AUDIT_ACTIONS) {
      const { text } = describeAudit({
        action,
        actor: { kind: 'participant', name: 'Peace' },
        details: {},
      })
      expect(text.length).toBeGreaterThan(0)
    }
  })

  it('names the picker but never a recipient', () => {
    expect(
      describeAudit({
        action: 'draw.picked',
        actor: { kind: 'participant', name: 'Iya' },
        details: {},
      }).text,
    ).toBe('Iya drew a slip')
  })

  it('counts cleared picks with the right plural', () => {
    const reset = (clearedPicks: number) =>
      describeAudit({
        action: 'draw.reset',
        actor: { kind: 'admin', name: null },
        details: { clearedPicks },
      }).text
    expect(reset(1)).toBe('Draw reset (1 pick cleared)')
    expect(reset(6)).toBe('Draw reset (6 picks cleared)')
  })

  it('flags peeks and failed sign-ins as alerts', () => {
    const tone = (action: 'draw.matchups_viewed' | 'admin.login_failed') =>
      describeAudit({
        action,
        actor: { kind: 'admin', name: null },
        details: {},
      }).tone
    expect(tone('draw.matchups_viewed')).toBe('alert')
    expect(tone('admin.login_failed')).toBe('alert')
  })
})

describe('AUDIT_FILTERS', () => {
  it('puts every action in exactly one category', () => {
    const categorised = Object.values(AUDIT_FILTERS).flatMap(
      (f) => f.actions ?? [],
    )
    expect([...categorised].sort()).toEqual([...AUDIT_ACTIONS].sort())
  })
})
