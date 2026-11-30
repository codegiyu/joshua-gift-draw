import { describe, expect, it } from 'vitest'
import { canComplete, pickRecipient } from './engine'
import type { Assignment, DrawState, Rng } from './engine'

/** Small seeded PRNG so failing property runs are reproducible. */
function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffled<T>(items: ReadonlyArray<T>, rng: Rng): Array<T> {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const family = ['nawe', 'mummy', 'peace', 'onyinye', 'chinenye', 'iya']

describe('pickRecipient: property checks', () => {
  it('always completes a full draw: no self-picks, no duplicates, everyone covered', () => {
    for (let seed = 1; seed <= 3000; seed++) {
      const rng = mulberry32(seed)
      const size = 3 + (seed % 10) // 3..12 participants
      const participantIds = Array.from({ length: size }, (_, i) => `p${i}`)
      const assignments: Array<Assignment> = []

      for (const giverId of shuffled(participantIds, rng)) {
        const result = pickRecipient(
          { participantIds, assignments },
          giverId,
          rng,
        )
        if (!result.ok) {
          throw new Error(`seed ${seed}: ${giverId} got ${result.reason}`)
        }
        assignments.push(result.assignment)
      }

      expect(assignments.every((a) => a.giverId !== a.recipientId)).toBe(true)
      expect(new Set(assignments.map((a) => a.recipientId)).size).toBe(size)
      expect(new Set(assignments.map((a) => a.giverId)).size).toBe(size)
    }
  })

  it('reaches every possible recipient for the first picker (no hidden bias to zero)', () => {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 500; seed++) {
      const result = pickRecipient(
        { participantIds: family, assignments: [] },
        'nawe',
        mulberry32(seed),
      )
      if (result.ok) seen.add(result.assignment.recipientId)
    }
    expect([...seen].sort()).toEqual(
      family.filter((id) => id !== 'nawe').sort(),
    )
  })
})

describe('pickRecipient: deadlock avoidance', () => {
  it('never lets the second-to-last picker strand the last one with themselves', () => {
    // a→b, b→a would leave c holding only "c". So b must draw c.
    const state: DrawState = {
      participantIds: ['a', 'b', 'c'],
      assignments: [{ giverId: 'a', recipientId: 'b' }],
    }
    for (let seed = 1; seed <= 200; seed++) {
      const result = pickRecipient(state, 'b', mulberry32(seed))
      expect(result).toMatchObject({
        ok: true,
        assignment: { recipientId: 'c' },
      })
    }
  })

  it('handles an rng that returns its maximum value', () => {
    const result = pickRecipient(
      { participantIds: family, assignments: [] },
      'iya',
      () => 0.9999999999,
    )
    expect(result.ok).toBe(true)
  })
})

describe('pickRecipient: guards', () => {
  it('returns the existing assignment instead of drawing again', () => {
    const state: DrawState = {
      participantIds: family,
      assignments: [{ giverId: 'peace', recipientId: 'iya' }],
    }
    expect(pickRecipient(state, 'peace', Math.random)).toEqual({
      ok: true,
      assignment: { giverId: 'peace', recipientId: 'iya' },
      alreadyDrawn: true,
    })
  })

  it('rejects an unknown giver', () => {
    expect(
      pickRecipient(
        { participantIds: family, assignments: [] },
        'stranger',
        Math.random,
      ),
    ).toEqual({ ok: false, reason: 'unknown-participant' })
  })

  it('refuses to draw with fewer than 3 participants', () => {
    expect(
      pickRecipient(
        { participantIds: ['a', 'b'], assignments: [] },
        'a',
        Math.random,
      ),
    ).toEqual({ ok: false, reason: 'not-enough-participants' })
  })

  it('reports no valid recipient when the stored state is already stuck', () => {
    // Corrupt state (e.g. edited by hand): only c is left, and only c can receive.
    const state: DrawState = {
      participantIds: ['a', 'b', 'c'],
      assignments: [
        { giverId: 'a', recipientId: 'b' },
        { giverId: 'b', recipientId: 'a' },
      ],
    }
    expect(pickRecipient(state, 'c', Math.random)).toEqual({
      ok: false,
      reason: 'no-valid-recipient',
    })
  })
})

describe('canComplete', () => {
  it('fails only when the last giver is the last recipient', () => {
    expect(canComplete(['c'], ['c'])).toBe(false)
    expect(canComplete(['c'], ['a'])).toBe(true)
    expect(canComplete(['a', 'b'], ['a', 'b'])).toBe(true)
  })

  it('respects custom exclusion rules', () => {
    const notCouple = (g: string, r: string) =>
      g !== r && !(g === 'a' && r === 'b') && !(g === 'b' && r === 'a')
    expect(canComplete(['a', 'b'], ['a', 'b'], notCouple)).toBe(false)
    expect(canComplete(['a', 'b', 'c'], ['a', 'b', 'c'], notCouple)).toBe(false)
    expect(
      canComplete(['a', 'b', 'c', 'd'], ['a', 'b', 'c', 'd'], notCouple),
    ).toBe(true)
  })
})
