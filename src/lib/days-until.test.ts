import { describe, expect, it } from 'vitest'
import { daysUntil, describeDays } from './days-until'

describe('daysUntil', () => {
  const giftDay = '2026-12-24T17:00:00.000Z' // 6pm in Lagos

  it('counts Lagos calendar days, not 24-hour blocks', () => {
    // 11pm in Lagos the night before.
    expect(daysUntil(giftDay, Date.parse('2026-12-23T22:00:00Z'))).toBe(1)
    // 00:30 in Lagos on gift day, still the 23rd in UTC.
    expect(daysUntil(giftDay, Date.parse('2026-12-23T23:30:00Z'))).toBe(0)
    expect(daysUntil(giftDay, Date.parse('2026-12-01T08:00:00Z'))).toBe(23)
    expect(daysUntil(giftDay, Date.parse('2026-12-25T08:00:00Z'))).toBe(-1)
  })

  it('describes the count', () => {
    expect([23, 1, 0, -1].map(describeDays)).toEqual([
      'in 23 days',
      'tomorrow',
      'today',
      'passed',
    ])
  })
})
