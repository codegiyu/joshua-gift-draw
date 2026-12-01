import { describe, expect, it } from 'vitest'
import { MUSIC, SOUNDS, transpose } from './sounds'

describe('sound effects', () => {
  it('are short and never loud enough to startle', () => {
    for (const [name, steps] of Object.entries(SOUNDS)) {
      expect(steps.length, name).toBeGreaterThan(0)
      for (const step of steps) {
        expect(step.gain, name).toBeLessThanOrEqual(0.25)
        expect(step.at + step.dur, name).toBeLessThanOrEqual(2.5)
        expect(step.freq, name).toBeGreaterThan(0)
      }
    }
  })

  it('raises pitch by semitones', () => {
    expect(transpose(440, 12)).toBeCloseTo(880)
    expect(transpose(440, 0)).toBe(440)
  })
})

describe('music loop', () => {
  it('has two melody eighths for every bass beat', () => {
    expect(MUSIC.melody).toHaveLength(MUSIC.bass.length * 2)
    expect(MUSIC.melody.length % 8).toBe(0)
  })
})
