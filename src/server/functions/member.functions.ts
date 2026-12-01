import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { pinSchema, slugSchema, wishlistSchema } from '#/lib/schemas'
import { createRateLimiter } from '../auth/rate-limit'
import {
  clientIp,
  currentMember,
  currentSession,
  endMemberSession,
  startMemberSession,
} from '../auth/session.server'
import { PIN_WINDOW_MS } from '../auth/pin-window'
import { verifyMemberPin } from '../services/auth.server'
import {
  getMemberView,
  getMyGiftee,
  getPublicDrawInfo,
  openMatch,
  pickWithPin,
} from '../services/draw.server'
import {
  listPublicParticipants,
  updateOwnWishlist,
} from '../services/participants.server'
import { memberMiddleware } from './middleware'
import { toResult } from './result'

// Per-IP cap on top of the per-member lockout, so one device can't cycle through members.
const signInLimiter = createRateLimiter({ limit: 20, windowMs: 15 * 60 * 1000 })
// Re-typing a PIN is limited per member, not per IP: a family on one Wi-Fi
// mustn't use up each other's tries. The wrong-PIN lockout applies as well.
const unlockLimiter = createRateLimiter({ limit: 15, windowMs: 15 * 60 * 1000 })

/** Signed-out landing data: who's playing, the countdown, and who (if anyone) is signed in. */
export const getLandingData = createServerFn({ method: 'GET' }).handler(
  async () => {
    const [participants, draw, me] = await Promise.all([
      listPublicParticipants(),
      getPublicDrawInfo(),
      currentMember(),
    ])
    // serverNow lets the countdown correct for a phone whose clock is wrong.
    return { participants, draw, me, serverNow: new Date().toISOString() }
  },
)

/** What to tell someone whose PIN wasn't accepted. */
function pinError(
  result: { reason: 'invalid' } | { reason: 'locked'; retryAfterMs: number },
) {
  if (result.reason === 'invalid') return "That PIN doesn't match. Try again."
  const minutes = Math.ceil(result.retryAfterMs / 60_000)
  return `Too many wrong PINs. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}, or ask the organiser.`
}

const tooManyTries = {
  ok: false as const,
  error: 'Too many tries. Take a short break and try again.',
}

export const signInMember = createServerFn({ method: 'POST' })
  .validator(z.object({ slug: slugSchema, pin: pinSchema }))
  .handler(async ({ data }) => {
    if (!signInLimiter.hit(clientIp()).allowed) return tooManyTries
    const result = await verifyMemberPin(data.slug, data.pin)
    if (result.ok) {
      startMemberSession(result.participant.id, result.sessionVersion)
      return { ok: true as const, participant: result.participant }
    }
    return { ok: false as const, error: pinError(result) }
  })

export const signOutMember = createServerFn({ method: 'POST' }).handler(
  async () => {
    endMemberSession()
    return { ok: true as const }
  },
)

/**
 * Null when signed out, rather than throwing through memberMiddleware: this
 * runs in the /me loader during SSR, where the middleware's 401 status would
 * stick to the page response and swallow the loader's redirect.
 */
export const getMyView = createServerFn({ method: 'GET' }).handler(async () => {
  const session = await currentSession()
  if (!session) return null
  const { member, pinMsLeft } = session
  const [view, everyone] = await Promise.all([
    getMemberView(member.id),
    listPublicParticipants(),
  ])
  return {
    ...view,
    pinMsLeft,
    // Names written on the slips: everyone but me. The same set no matter who
    // has drawn whom, so it reveals nothing about the draw.
    players: everyone.filter((p) => p.id !== member.id),
    serverNow: new Date().toISOString(),
  }
})

const pickMessages = {
  'draw-not-open': "The draw isn't open right now.",
  'not-in-draw': "You're not part of this draw. Ask the organiser.",
  'no-valid-recipient':
    'Something is off with the draw. Please tell the organiser.',
  busy: 'Lots of people are drawing at once. Give it another go.',
} as const

/** The giver id comes from the session, never from the request body. */
export const drawMyGiftee = createServerFn({ method: 'POST' })
  .middleware([memberMiddleware])
  .handler(async ({ context }) => {
    const outcome = await pickWithPin(context.member.id, context.pinMsLeft > 0)
    if (outcome.ok) {
      return {
        ok: true as const,
        giftee: outcome.giftee,
        closesInMs: context.pinMsLeft,
      }
    }
    return outcome.reason === 'pin-required'
      ? {
          ok: false as const,
          needsPin: true,
          error: 'Enter your PIN again to draw.',
        }
      : {
          ok: false as const,
          needsPin: false,
          error: pickMessages[outcome.reason],
        }
  })

/** Hands over the match, only if the PIN was typed recently. */
export const openMyMatch = createServerFn({ method: 'POST' })
  .middleware([memberMiddleware])
  .handler(async ({ context }) => {
    const outcome = await openMatch(context.member.id, context.pinMsLeft > 0)
    return outcome.ok ? { ...outcome, closesInMs: context.pinMsLeft } : outcome
  })

/**
 * The PIN, typed again by someone already signed in. Same lockout and limits
 * as signing in; it restarts the PIN window and returns the match, if any.
 */
export const unlockMyMatch = createServerFn({ method: 'POST' })
  .middleware([memberMiddleware])
  .validator(z.object({ pin: pinSchema }))
  .handler(async ({ context, data }) => {
    if (!unlockLimiter.hit(context.member.id).allowed) return tooManyTries
    const result = await verifyMemberPin(
      context.member.slug,
      data.pin,
      new Date(),
      'participant.unlocked',
    )
    if (!result.ok) return { ok: false as const, error: pinError(result) }
    startMemberSession(result.participant.id, result.sessionVersion)
    return {
      ok: true as const,
      giftee: await getMyGiftee(result.participant.id),
      closesInMs: PIN_WINDOW_MS,
    }
  })

export const updateMyWishlist = createServerFn({ method: 'POST' })
  .middleware([memberMiddleware])
  .validator(z.object({ wishlist: wishlistSchema }))
  .handler(async ({ context, data }) =>
    toResult(() => updateOwnWishlist(context.member.id, data.wishlist)),
  )
