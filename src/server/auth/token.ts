import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * Minimal signed session token: base64url(JSON payload) + "." + HMAC-SHA256.
 * Not encrypted; it only carries ids. Revocation works through `ver`, which
 * must match a value the server derives fresh on each request.
 */
export interface SessionPayload {
  kind: 'member' | 'admin'
  /** Participant id for members, "admin" for the admin. */
  sub: string
  /** Session version; a mismatch with the server's current value revokes it. */
  ver: string
  /** Members: when the PIN was last typed, seconds since epoch. */
  pinAt?: number
  /** Expiry, seconds since epoch. */
  exp: number
}

const sign = (data: string, secret: string) =>
  createHmac('sha256', secret).update(data).digest('base64url')

export function createToken(payload: SessionPayload, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${body}.${sign(body, secret)}`
}

function isPayload(value: unknown): value is SessionPayload {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    (v.kind === 'member' || v.kind === 'admin') &&
    typeof v.sub === 'string' &&
    typeof v.ver === 'string' &&
    (v.pinAt === undefined || typeof v.pinAt === 'number') &&
    typeof v.exp === 'number'
  )
}

/** Returns the payload if the signature is valid and it hasn't expired, else null. */
export function verifyToken(
  token: string,
  secret: string,
  nowMs: number = Date.now(),
): SessionPayload | null {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [body, signature] = parts
  if (!body || !signature) return null

  const expected = Buffer.from(sign(body, secret))
  const actual = Buffer.from(signature)
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return null
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
  } catch {
    return null // signed by us but unparseable: treat as invalid, not a crash
  }
  if (!isPayload(parsed)) return null
  if (parsed.exp * 1000 <= nowMs) return null
  return parsed
}
