import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import {
  genderSchema,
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
import { MAX_UPLOAD_BYTES, detectImageType } from '../uploads/image-check'
import {
  deleteImage,
  putImage,
  uploadsEnabled,
} from '../uploads/storage.server'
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
    return { participants, draw, uploadsEnabled: uploadsEnabled() }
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
  gender: genderSchema,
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
    toResult(async () => {
      const { participant, replacedImageUrl } = await updateParticipant(
        id,
        fields,
      )
      await deleteImage(replacedImageUrl)
      return participant
    }),
  )

export const removeParticipant = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator(z.object({ id: objectIdSchema }))
  .handler(async ({ data }) =>
    toResult(async () => {
      const { imageUrl } = await deleteParticipant(data.id)
      await deleteImage(imageUrl)
    }),
  )

/**
 * Takes a photo (already square-cropped and resized in the browser), checks
 * its real type and size, stores it in R2 and returns the public URL. The
 * admin then saves that URL on the member.
 */
export const uploadParticipantPhoto = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator((data: unknown) => {
    if (!(data instanceof FormData)) throw new Error('Expected form data')
    const file = data.get('photo')
    if (!(file instanceof File)) throw new Error('Choose a photo first')
    return file
  })
  .handler(async ({ data: file }) => {
    if (!uploadsEnabled()) {
      return { ok: false as const, error: 'Photo uploads are not set up yet.' }
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return { ok: false as const, error: 'That photo is too large.' }
    }
    const bytes = new Uint8Array(await file.arrayBuffer())
    const type = detectImageType(bytes)
    if (!type) {
      return { ok: false as const, error: 'Use a JPG, PNG or WebP photo.' }
    }
    try {
      return { ok: true as const, url: await putImage(bytes, type) }
    } catch (error) {
      console.error('[upload] failed', error)
      return { ok: false as const, error: 'Upload failed. Please try again.' }
    }
  })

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
