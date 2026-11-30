import { beforeEach, describe, expect, it } from 'vitest'
import { clearDb, seedFamily } from '../../../test/db'
import { openDraw, resetDraw } from './draw.server'
import {
  createParticipant,
  deleteParticipant,
  listAdminParticipants,
  listPublicParticipants,
  slugify,
  updateParticipant,
} from './participants.server'

beforeEach(clearDb)

describe('participants', () => {
  it('public list exposes only id, name, slug and image', async () => {
    await seedFamily()
    const list = await listPublicParticipants()
    expect(list).toHaveLength(6)
    for (const p of list) {
      expect(Object.keys(p).sort()).toEqual(['id', 'imageUrl', 'name', 'slug'])
    }
    expect(JSON.stringify(list)).not.toMatch(/scrypt|pinHash|wishlist/)
  })

  it('admin list includes wishlist but never the PIN hash', async () => {
    await seedFamily(['Nawe', 'Mummy', 'Peace'])
    const list = await listAdminParticipants()
    expect(list[0]).toHaveProperty('wishlist')
    expect(JSON.stringify(list)).not.toMatch(/scrypt|pinHash/)
  })

  it('rejects a duplicate name (by slug)', async () => {
    await seedFamily(['Peace', 'Iya', 'Nawe'])
    await expect(
      createParticipant({
        name: 'peace',
        pin: '9999',
        imageUrl: null,
        wishlist: '',
      }),
    ).rejects.toMatchObject({ code: 'name-taken' })
  })

  it('locks adding and removing members once the draw opens, until reset', async () => {
    const [nawe] = await seedFamily(['Nawe', 'Mummy', 'Peace'])
    await openDraw()

    await expect(
      createParticipant({
        name: 'Late',
        pin: '1111',
        imageUrl: null,
        wishlist: '',
      }),
    ).rejects.toMatchObject({ code: 'draw-locked' })
    await expect(deleteParticipant(nawe.id)).rejects.toMatchObject({
      code: 'draw-locked',
    })

    // Editing details is still fine mid-draw.
    await expect(
      updateParticipant(nawe.id, {
        name: 'Nawe',
        imageUrl: null,
        wishlist: 'Books',
      }),
    ).resolves.toMatchObject({ name: 'Nawe' })

    await resetDraw()
    await expect(deleteParticipant(nawe.id)).resolves.toBeUndefined()
  })

  it('slugifies names with accents and spaces', () => {
    expect(slugify('  Ọ́nyinye  Joshua ')).toBe('onyinye-joshua')
    expect(slugify('!!!')).toBe('member')
  })
})
