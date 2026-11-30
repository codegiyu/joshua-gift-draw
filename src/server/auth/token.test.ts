import { describe, expect, it } from 'vitest'
import { createToken, verifyToken } from './token'
import type { SessionPayload } from './token'

const secret = 's'.repeat(32)
const now = Date.UTC(2026, 11, 1)
const payload: SessionPayload = {
  kind: 'member',
  sub: 'abc123',
  ver: '0',
  exp: now / 1000 + 60,
}

describe('session tokens', () => {
  it('round-trips a valid token', () => {
    expect(verifyToken(createToken(payload, secret), secret, now)).toEqual(
      payload,
    )
  })

  it('rejects a token signed with another secret', () => {
    expect(
      verifyToken(createToken(payload, 'o'.repeat(32)), secret, now),
    ).toBeNull()
  })

  it('rejects a tampered payload (member promoting itself to admin)', () => {
    const [, signature] = createToken(payload, secret).split('.')
    const forged = Buffer.from(
      JSON.stringify({ ...payload, kind: 'admin', sub: 'admin' }),
    ).toString('base64url')
    expect(verifyToken(`${forged}.${signature}`, secret, now)).toBeNull()
  })

  it('rejects an expired token', () => {
    const token = createToken(payload, secret)
    expect(verifyToken(token, secret, now + 61_000)).toBeNull()
  })

  it('rejects garbage without throwing', () => {
    for (const junk of ['', 'a', 'a.b', 'a.b.c', '..', 'x'.repeat(500)]) {
      expect(verifyToken(junk, secret, now)).toBeNull()
    }
  })
})
