import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import {
  imageUrlSchema,
  nameSchema,
  objectIdSchema,
  pinSchema,
  wishlistSchema,
} from '#/lib/schemas'
import { createRateLimiter } from '../auth/rate-limit'
import {
  clientIp,
  endAdminSession,
  isAdmin,
  startAdminSession,
} from '../auth/session.server'
import { listAudit, recordAudit } from '../services/audit.server'
import { AUDIT_ACTIONS } from '#/lib/audit-actions'
import { verifyAdminCredentials } from '../services/auth.server'
import {
  closeDraw,
  getAdminDrawSummary,
  getMatchups,
  openDraw,
  resetDraw,
  setGiftDay,
  setRevealed,
} from '../services/draw.server'
import {
  createParticipant,
  deleteParticipant,
  listAdminParticipants,
  resetParticipantPin,
  updateParticipant,
} from '../services/participants.server'
import { adminMiddleware } from './middleware'
import { toResult } from './result'

const adminSignInLimiter = createRateLimiter({
  limit: 10,
  windowMs: 15 * 60 * 1000,
})

// ── Session ─────────────────────────────────────────────────────────────────

export const getAdminStatus = createServerFn({ method: 'GET' }).handler(
  async () => ({
    signedIn: isAdmin(),
  }),
)

export const signInAdmin = createServerFn({ method: 'POST' })
  .validator(
    z.object({ email: z.string().max(200), password: z.string().max(200) }),
  )
  .handler(async ({ data }) => {
    if (!adminSignInLimiter.hit(clientIp()).allowed) {
      return {
        ok: false as const,
        error: 'Too many attempts. Try again in 15 minutes.',
      }
    }
    if (!(await verifyAdminCredentials(data.email, data.password))) {
      return { ok: false as const, error: 'Wrong email or password.' }
    }
    startAdminSession()
    return { ok: true as const }
  })

export const signOutAdmin = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .handler(async () => {
    endAdminSession()
    await recordAudit({ kind: 'admin' }, 'admin.logout')
    return { ok: true as const }
  })

// ── Dashboard ───────────────────────────────────────────────────────────────

export const getAdminDashboard = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => {
    const [participants, draw] = await Promise.all([
      listAdminParticipants(),
      getAdminDrawSummary(),
    ])
    return { participants, draw }
  })

/** The secret list. Each call is audited inside getMatchups. */
export const revealMatchups = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .handler(async () => toResult(getMatchups))

const auditActions = z.enum(AUDIT_ACTIONS)

export const getAuditLog = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .validator(
    z.object({
      limit: z.number().int().min(1).max(100).default(50),
      before: objectIdSchema.optional(),
      actions: z.array(auditActions).max(20).optional(),
    }),
  )
  .handler(async ({ data }) => listAudit(data))

// ── Participants ────────────────────────────────────────────────────────────

const participantFields = z.object({
  name: nameSchema,
  imageUrl: imageUrlSchema,
  wishlist: wishlistSchema,
})

export const addParticipant = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(participantFields.extend({ pin: pinSchema }))
  .handler(async ({ data }) => toResult(() => createParticipant(data)))

export const editParticipant = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(participantFields.extend({ id: objectIdSchema }))
  .handler(async ({ data: { id, ...fields } }) =>
    toResult(() => updateParticipant(id, fields)),
  )

export const removeParticipant = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(z.object({ id: objectIdSchema }))
  .handler(async ({ data }) => toResult(() => deleteParticipant(data.id)))

export const resetPin = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(z.object({ id: objectIdSchema, pin: pinSchema }))
  .handler(async ({ data }) =>
    toResult(() => resetParticipantPin(data.id, data.pin)),
  )

// ── Draw controls ───────────────────────────────────────────────────────────

const summarize = <T>(work: () => Promise<T>) =>
  toResult(async () => {
    await work()
    return getAdminDrawSummary()
  })

export const openTheDraw = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .handler(async () => summarize(() => openDraw()))

export const closeTheDraw = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .handler(async () => summarize(() => closeDraw()))

/** Requires typing RESET so a stray click can't wipe everyone's picks. */
export const resetTheDraw = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(z.object({ confirm: z.literal('RESET') }))
  .handler(async () => summarize(() => resetDraw()))

export const updateGiftDay = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(
    z.object({ giftDayAt: z.iso.datetime({ offset: true }).nullable() }),
  )
  .handler(async ({ data }) =>
    summarize(() =>
      setGiftDay(data.giftDayAt ? new Date(data.giftDayAt) : null),
    ),
  )

export const updateReveal = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(z.object({ revealed: z.boolean() }))
  .handler(async ({ data }) => summarize(() => setRevealed(data.revealed)))
