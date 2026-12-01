import { beforeEach, describe, expect, it } from 'vitest'
import { clearDb, seedFamily } from '../../../test/db'
import type { PublicParticipant } from './participants.server'
import { listAudit } from './audit.server'
import {
  closeDraw,
  getMatchups,
  getMemberView,
  getMyGiftee,
  openMatch,
  pickWithPin,
  getPublicDrawInfo,
  loadDraw,
  openDraw,
  performPick,
  resetDraw,
  setGiftDay,
  setRevealed,
} from './draw.server'

beforeEach(clearDb)

async function drawEveryone(family: Array<PublicParticipant>) {
  const giftees = new Map<string, string>()
  for (const member of family) {
    const outcome = await performPick(member.id)
    if (!outcome.ok) throw new Error(`${member.name}: ${outcome.reason}`)
    giftees.set(member.id, outcome.giftee.id)
  }
  return giftees
}

describe('opening and closing', () => {
  it('needs at least 3 members to open', async () => {
    await seedFamily(['Nawe', 'Mummy'])
    await expect(openDraw()).rejects.toMatchObject({
      code: 'not-enough-participants',
    })
  })

  it('refuses picks before the draw opens and after it closes', async () => {
    const family = await seedFamily()
    expect(await performPick(family[0].id)).toEqual({
      ok: false,
      reason: 'draw-not-open',
    })
    await openDraw()
    await closeDraw()
    expect(await performPick(family[0].id)).toEqual({
      ok: false,
      reason: 'draw-not-open',
    })
  })

  it('reset clears every pick and goes back to setup', async () => {
    const family = await seedFamily()
    await openDraw()
    await performPick(family[0].id)
    const draw = await resetDraw()
    expect(draw).toMatchObject({
      status: 'setup',
      assignments: [],
      participantIds: [],
    })
  })
})

describe('picking', () => {
  it('completes a full family draw and closes itself', async () => {
    const family = await seedFamily()
    await openDraw()
    const giftees = await drawEveryone(family)

    expect(
      [...giftees].every(([giver, recipient]) => giver !== recipient),
    ).toBe(true)
    expect(new Set(giftees.values()).size).toBe(family.length)
    expect((await loadDraw()).status).toBe('closed')
  })

  it('returns the same giftee on a second pick instead of drawing again', async () => {
    const family = await seedFamily()
    await openDraw()
    const first = await performPick(family[2].id)
    const second = await performPick(family[2].id)
    if (!first.ok || !second.ok) throw new Error('picks should succeed')
    expect(second.giftee.id).toBe(first.giftee.id)
    expect(second.alreadyDrawn).toBe(true)
    expect((await loadDraw()).assignments).toHaveLength(1)
  })

  it('stays consistent when the whole family taps at the same moment', async () => {
    for (let round = 0; round < 5; round++) {
      await clearDb()
      const family = await seedFamily()
      await openDraw()

      const outcomes = await Promise.all(family.map((m) => performPick(m.id)))

      expect(outcomes.every((o) => o.ok)).toBe(true)
      const draw = await loadDraw()
      expect(draw.assignments).toHaveLength(6)
      expect(
        draw.assignments.every((a) => !a.giverId.equals(a.recipientId)),
      ).toBe(true)
      expect(
        new Set(draw.assignments.map((a) => a.recipientId.toHexString())).size,
      ).toBe(6)
      expect(draw.status).toBe('closed')
    }
  }, 60_000) // 5 rounds, each hashing 6 PINs: slow on a busy machine

  it('handles one member double-tapping in parallel', async () => {
    const family = await seedFamily()
    await openDraw()
    const [a, b] = await Promise.all([
      performPick(family[0].id),
      performPick(family[0].id),
    ])
    if (!a.ok || !b.ok) throw new Error('picks should succeed')
    expect(a.giftee.id).toBe(b.giftee.id)
    expect((await loadDraw()).assignments).toHaveLength(1)
  })
})

describe('anonymity', () => {
  it('the member view carries no match at all, and no gifter before the reveal', async () => {
    const family = await seedFamily()
    await openDraw()
    const giftees = await drawEveryone(family)

    const nawe = family[0]
    const view = await getMemberView(nawe.id)
    expect(view.hasDrawn).toBe(true)
    expect((await getMyGiftee(nawe.id))?.id).toBe(giftees.get(nawe.id))
    expect(view.gifter).toBeNull()

    // Nobody else's id appears anywhere in the payload.
    const serialized = JSON.stringify(view)
    // Not even my own giftee is in it: only me.
    const allowed = new Set([nawe.id])
    for (const member of family) {
      if (!allowed.has(member.id)) expect(serialized).not.toContain(member.id)
    }
  })

  it('shows who drew me only after the reveal', async () => {
    const family = await seedFamily()
    await openDraw()
    const giftees = await drawEveryone(family)
    await setRevealed(true)

    const peace = family[2]
    const view = await getMemberView(peace.id)
    const expectedGifter = [...giftees].find(
      ([, recipient]) => recipient === peace.id,
    )?.[0]
    expect(view.gifter?.id).toBe(expectedGifter)
  })

  it('public info has counts only', async () => {
    const family = await seedFamily()
    await openDraw()
    await performPick(family[0].id)
    const info = await getPublicDrawInfo()
    expect(info).toEqual({
      status: 'open',
      giftDayAt: null,
      progress: { drawn: 1, total: 6 },
    })
  })

  it('audit log records that a pick happened, never who was drawn', async () => {
    const family = await seedFamily()
    await openDraw()
    const giftees = await drawEveryone(family)

    const picks = await listAudit({ limit: 100, actions: ['draw.picked'] })
    expect(picks).toHaveLength(6)
    for (const entry of picks) {
      expect(entry.details).toEqual({})
      const serialized = JSON.stringify(entry)
      for (const recipientId of giftees.values()) {
        // The giver's own id isn't stored as text either; only their name.
        expect(serialized).not.toContain(recipientId)
      }
    }
  })

  it('logs every matchups view', async () => {
    const family = await seedFamily()
    await openDraw()
    await drawEveryone(family)
    const pairs = await getMatchups()
    expect(pairs).toHaveLength(6)
    const views = await listAudit({
      limit: 10,
      actions: ['draw.matchups_viewed'],
    })
    expect(views).toHaveLength(1)
  })
})

describe('behind the PIN', () => {
  it('gives out a match only when the PIN is fresh', async () => {
    const family = await seedFamily()
    await openDraw()
    const [nawe] = family
    expect(await openMatch(nawe.id, true)).toEqual({
      ok: false,
      reason: 'not-drawn',
    })
    const drawn = await pickWithPin(nawe.id, true)
    if (!drawn.ok) throw new Error(drawn.reason)

    expect(await openMatch(nawe.id, false)).toEqual({
      ok: false,
      reason: 'pin-required',
    })
    expect(await openMatch(nawe.id, true)).toMatchObject({
      ok: true,
      giftee: { id: drawn.giftee.id },
    })
  })

  it('will not draw, or hand back an existing match, on a stale PIN', async () => {
    const family = await seedFamily()
    await openDraw()
    const [nawe, mummy] = family
    await pickWithPin(nawe.id, true)

    const again = await pickWithPin(nawe.id, false)
    expect(again).toEqual({ ok: false, reason: 'pin-required' })
    expect(JSON.stringify(again)).not.toContain('giftee')

    expect(await pickWithPin(mummy.id, false)).toEqual({
      ok: false,
      reason: 'pin-required',
    })
    expect((await loadDraw()).assignments).toHaveLength(1)
  })
})

describe('gift day and reveal', () => {
  it('reveals automatically on gift day, and logs it once', async () => {
    const family = await seedFamily()
    await openDraw()
    await drawEveryone(family)
    const giftDay = new Date('2026-12-24T18:00:00Z')
    await setGiftDay(giftDay, new Date('2026-12-01T00:00:00Z'))

    expect((await loadDraw(new Date('2026-12-24T17:59:00Z'))).status).toBe(
      'closed',
    )

    const onTheDay = new Date('2026-12-24T18:00:01Z')
    await Promise.all([
      loadDraw(onTheDay),
      loadDraw(onTheDay),
      loadDraw(onTheDay),
    ])
    expect((await loadDraw(onTheDay)).status).toBe('revealed')

    const reveals = await listAudit({ limit: 10, actions: ['draw.revealed'] })
    expect(reveals).toHaveLength(1)
    expect(reveals[0].actor.kind).toBe('system')
  })

  it("won't un-reveal after gift day (it would flip straight back)", async () => {
    const family = await seedFamily()
    await openDraw()
    await drawEveryone(family)
    const giftDay = new Date('2026-12-24T18:00:00Z')
    await setGiftDay(giftDay, new Date('2026-12-01T00:00:00Z'))
    const after = new Date('2026-12-25T00:00:00Z')
    await loadDraw(after)
    await expect(setRevealed(false, after)).rejects.toMatchObject({
      code: 'invalid-state',
    })
  })

  it('un-reveal before gift day returns to closed', async () => {
    const family = await seedFamily()
    await openDraw()
    await drawEveryone(family)
    await setRevealed(true)
    expect((await setRevealed(false)).status).toBe('closed')
  })
})
