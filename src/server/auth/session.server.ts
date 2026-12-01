import {
  deleteCookie,
  getCookie,
  getRequestIP,
  setCookie,
} from '@tanstack/react-start/server'
import { env } from '../env.server'
import {
  adminSessionVersion,
  isValidAdminSession,
  resolveMemberSession,
} from '../services/auth.server'
import type { PublicParticipant } from '../services/participants.server'
import { createToken, verifyToken } from './token'
import { pinTimeLeftMs } from './pin-window'

const isProd = env.NODE_ENV === 'production'

// __Host- binds the cookie to this exact origin; it requires Secure, so HTTPS-only.
const MEMBER_COOKIE = isProd ? '__Host-gd_member' : 'gd_member'
const ADMIN_COOKIE = isProd ? '__Host-gd_admin' : 'gd_admin'

const MEMBER_MAX_AGE_S = 60 * 60 * 24 * 60 // through gift day
const ADMIN_MAX_AGE_S = 60 * 60 * 12

const baseCookie = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax',
  path: '/',
} as const

const nowSeconds = () => Math.floor(Date.now() / 1000)

/** Called only straight after a correct PIN, which starts the PIN window. */
export function startMemberSession(
  participantId: string,
  sessionVersion: number,
): void {
  const token = createToken(
    {
      kind: 'member',
      sub: participantId,
      ver: String(sessionVersion),
      pinAt: nowSeconds(),
      exp: nowSeconds() + MEMBER_MAX_AGE_S,
    },
    env.SESSION_SECRET,
  )
  setCookie(MEMBER_COOKIE, token, { ...baseCookie, maxAge: MEMBER_MAX_AGE_S })
}

export function endMemberSession(): void {
  deleteCookie(MEMBER_COOKIE, baseCookie)
}

export async function currentSession(): Promise<{
  member: PublicParticipant
  /** Time left before the PIN must be typed again to see or draw a match. */
  pinMsLeft: number
} | null> {
  const token = getCookie(MEMBER_COOKIE)
  if (!token) return null
  const payload = verifyToken(token, env.SESSION_SECRET)
  if (!payload) return null
  const member = await resolveMemberSession(payload)
  return member
    ? { member, pinMsLeft: pinTimeLeftMs(payload.pinAt, Date.now()) }
    : null
}

export async function currentMember(): Promise<PublicParticipant | null> {
  return (await currentSession())?.member ?? null
}

export function startAdminSession(): void {
  const token = createToken(
    {
      kind: 'admin',
      sub: 'admin',
      ver: adminSessionVersion(),
      exp: nowSeconds() + ADMIN_MAX_AGE_S,
    },
    env.SESSION_SECRET,
  )
  setCookie(ADMIN_COOKIE, token, { ...baseCookie, maxAge: ADMIN_MAX_AGE_S })
}

export function endAdminSession(): void {
  deleteCookie(ADMIN_COOKIE, baseCookie)
}

export function isAdmin(): boolean {
  const token = getCookie(ADMIN_COOKIE)
  if (!token) return false
  const payload = verifyToken(token, env.SESSION_SECRET)
  return payload !== null && isValidAdminSession(payload)
}

/** Behind Coolify's proxy the client IP arrives in X-Forwarded-For. */
export const clientIp = (): string =>
  getRequestIP({ xForwardedFor: true }) ?? 'unknown'
