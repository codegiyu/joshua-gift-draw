import { beforeEach, describe, expect, it } from 'vitest'
import { clearDb, seedFamily } from '../../../test/db'
import {
  TEST_ADMIN_EMAIL,
  TEST_ADMIN_PASSWORD,
} from '../../../test/integration-env'
import { listAudit } from './audit.server'
import {
  MAX_PIN_ATTEMPTS,
  PIN_LOCK_MS,
  adminSessionVersion,
  isValidAdminSession,
  resolveMemberSession,
  verifyAdminCredentials,
  verifyMemberPin,
} from './auth.server'
import { resetParticipantPin } from './participants.server'

beforeEach(clearDb)

describe('member PIN sign-in', () => {
  it('accepts the right PIN', async () => {
    await seedFamily(['Nawe', 'Mummy', 'Peace'])
    const result = await verifyMemberPin('nawe', '1234')
    expect(result).toMatchObject({ ok: true, participant: { name: 'Nawe' } })
  })

  it('gives the same answer for an unknown member as for a wrong PIN', async () => {
    await seedFamily(['Nawe', 'Mummy', 'Peace'])
    expect(await verifyMemberPin('nobody', '1234')).toEqual({
      ok: false,
      reason: 'invalid',
    })
    expect(await verifyMemberPin('nawe', '0000')).toEqual({
      ok: false,
      reason: 'invalid',
    })
  })

  it(`locks after ${MAX_PIN_ATTEMPTS} wrong PINs, even against the right one`, async () => {
    await seedFamily(['Nawe', 'Mummy', 'Peace'])
    const now = new Date('2026-12-10T12:00:00Z')

    for (let i = 1; i < MAX_PIN_ATTEMPTS; i++) {
      expect(await verifyMemberPin('peace', '0000', now)).toMatchObject({
        reason: 'invalid',
      })
    }
    expect(await verifyMemberPin('peace', '0000', now)).toMatchObject({
      reason: 'locked',
    })
    expect(await verifyMemberPin('peace', '1234', now)).toMatchObject({
      reason: 'locked',
    })

    const later = new Date(now.getTime() + PIN_LOCK_MS + 1000)
    expect(await verifyMemberPin('peace', '1234', later)).toMatchObject({
      ok: true,
    })

    const actions = (await listAudit({ limit: 50 })).map((e) => e.action)
    expect(actions).toContain('participant.locked')
  })

  it('holds the lock when wrong guesses arrive in parallel', async () => {
    await seedFamily(['Nawe', 'Mummy', 'Peace'])
    const now = new Date('2026-12-10T12:00:00Z')
    await Promise.all(
      Array.from({ length: 10 }, () => verifyMemberPin('mummy', '0000', now)),
    )
    expect(await verifyMemberPin('mummy', '1234', now)).toMatchObject({
      reason: 'locked',
    })
  })

  it('PIN reset unlocks the member and signs out old sessions', async () => {
    const [nawe] = await seedFamily(['Nawe', 'Mummy', 'Peace'])
    const login = await verifyMemberPin('nawe', '1234')
    if (!login.ok) throw new Error('expected login to succeed')

    const oldSession = {
      kind: 'member' as const,
      sub: nawe.id,
      ver: String(login.sessionVersion),
      exp: Date.now() / 1000 + 60,
    }
    expect(await resolveMemberSession(oldSession)).toMatchObject({
      name: 'Nawe',
    })

    await resetParticipantPin(nawe.id, '5678')
    expect(await resolveMemberSession(oldSession)).toBeNull()
    expect(await verifyMemberPin('nawe', '1234')).toMatchObject({ ok: false })
    expect(await verifyMemberPin('nawe', '5678')).toMatchObject({ ok: true })
  })

  it('rejects a member session presented as admin and vice versa', async () => {
    const [nawe] = await seedFamily(['Nawe', 'Mummy', 'Peace'])
    const exp = Date.now() / 1000 + 60
    expect(
      isValidAdminSession({
        kind: 'member',
        sub: 'admin',
        ver: adminSessionVersion(),
        exp,
      }),
    ).toBe(false)
    expect(
      await resolveMemberSession({
        kind: 'admin',
        sub: nawe.id,
        ver: '0',
        exp,
      }),
    ).toBeNull()
  })
})

describe('admin sign-in', () => {
  it('accepts the configured credentials, case-insensitive on email', async () => {
    expect(
      await verifyAdminCredentials(
        TEST_ADMIN_EMAIL.toUpperCase(),
        TEST_ADMIN_PASSWORD,
      ),
    ).toBe(true)
  })

  it('rejects a wrong password or email and logs the failure', async () => {
    expect(await verifyAdminCredentials(TEST_ADMIN_EMAIL, 'nope')).toBe(false)
    expect(
      await verifyAdminCredentials('other@example.com', TEST_ADMIN_PASSWORD),
    ).toBe(false)
    const actions = (await listAudit({ limit: 10 })).map((e) => e.action)
    expect(actions.filter((a) => a === 'admin.login_failed')).toHaveLength(2)
  })
})
