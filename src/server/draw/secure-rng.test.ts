import { describe, expect, it } from 'vitest'
import { secureRng } from './secure-rng'

describe('secureRng', () => {
  it('stays within [0, 1) and actually varies', () => {
    const samples = Array.from({ length: 10_000 }, secureRng)
    expect(samples.every((x) => x >= 0 && x < 1)).toBe(true)
    expect(new Set(samples).size).toBeGreaterThan(9_990)
    expect(samples.some((x) => x < 0.1) && samples.some((x) => x > 0.9)).toBe(
      true,
    )
  })
})
