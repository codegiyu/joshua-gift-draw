import { describe, expect, it } from 'vitest'
import {
  formatLagos,
  fromLagosInputValue,
  toLagosInputValue,
} from './lagos-time'

describe('Lagos time helpers', () => {
  it('shows a UTC instant as Lagos wall-clock time', () => {
    expect(toLagosInputValue('2026-12-24T17:00:00.000Z')).toBe(
      '2026-12-24T18:00',
    )
    // Crosses midnight.
    expect(toLagosInputValue('2026-12-31T23:30:00.000Z')).toBe(
      '2027-01-01T00:30',
    )
  })

  it('reads an input value as Lagos time', () => {
    const iso = fromLagosInputValue('2026-12-24T18:00')
    expect(iso).toBe('2026-12-24T18:00:00+01:00')
    expect(new Date(iso ?? '').toISOString()).toBe('2026-12-24T17:00:00.000Z')
  })

  it('round-trips', () => {
    const value = '2026-12-25T09:15'
    expect(toLagosInputValue(fromLagosInputValue(value) ?? '')).toBe(value)
  })

  it('rejects malformed input', () => {
    expect(fromLagosInputValue('')).toBeNull()
    expect(fromLagosInputValue('24/12/2026 18:00')).toBeNull()
    expect(fromLagosInputValue('2026-13-40T99:99')).toBeNull()
  })

  it('formats for display with the WAT label', () => {
    expect(formatLagos('2026-12-24T17:00:00.000Z')).toMatch(
      /Thu,? 24 Dec 2026,? 6:00\s?pm WAT/i,
    )
  })
})
