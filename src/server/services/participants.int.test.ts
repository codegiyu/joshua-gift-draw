import { beforeEach, describe, expect, it } from 'vitest'
import { clearDb, seedFamily } from '../../../test/db'
import { collections } from '../models.server'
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
  it('public list exposes only id, name, slug, image and gender', async () => {
    await seedFamily()
    const list = await listPublicParticipants()
    expect(list).toHaveLength(6)
    for (const p of list) {
      expect(Object.keys(p).sort()).toEqual([
        'gender',
        'id',
        'imageUrl',
        'name',
        'slug',
      ])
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
        gender: 'female',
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
        gender: 'female',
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
        gender: 'female',
        wishlist: 'Books',
      }),
    ).resolves.toMatchObject({ participant: { name: 'Nawe' } })

    await resetDraw()
    await expect(deleteParticipant(nawe.id)).resolves.toEqual({
      imageUrl: null,
    })
  })

  it('reports the replaced photo so storage can be cleaned up', async () => {
    const [peace] = await seedFamily(['Peace', 'Iya', 'Nawe'])
    const fields = { name: 'Peace', gender: 'female' as const, wishlist: '' }
    const first = await updateParticipant(peace.id, {
      ...fields,
      imageUrl: 'https://cdn.example.com/a.webp',
    })
    expect(first.replacedImageUrl).toBeNull()

    const same = await updateParticipant(peace.id, {
      ...fields,
      imageUrl: 'https://cdn.example.com/a.webp',
    })
    expect(same.replacedImageUrl).toBeNull()

    const swapped = await updateParticipant(peace.id, {
      ...fields,
      imageUrl: 'https://cdn.example.com/b.webp',
    })
    expect(swapped.replacedImageUrl).toBe('https://cdn.example.com/a.webp')
    expect(swapped.participant.imageUrl).toBe('https://cdn.example.com/b.webp')
  })

  it('saves a gender, and reads members saved without one as female', async () => {
    const [nawe] = await seedFamily(['Nawe', 'Mummy', 'Peace'])
    const { participants } = await collections()
    // How a member created before this field existed looks in the database.
    await participants.updateOne({ slug: 'nawe' }, { $unset: { gender: '' } })
    const genderOf = async (id: string) =>
      (await listPublicParticipants()).find((p) => p.id === id)?.gender
    expect(await genderOf(nawe.id)).toBe('female')

    await updateParticipant(nawe.id, {
      name: 'Nawe',
      imageUrl: null,
      gender: 'male',
      wishlist: '',
    })
    expect(await genderOf(nawe.id)).toBe('male')
  })

  it('slugifies names with accents and spaces', () => {
    expect(slugify('  Ọ́nyinye  Joshua ')).toBe('onyinye-joshua')
    expect(slugify('!!!')).toBe('member')
  })
})
