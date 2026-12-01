import { z } from 'zod'
import { GENDERS } from './gender'

/** Shared by forms (client) and server functions (server). */

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Name is required')
  .max(40, 'Keep it under 40 characters')

export const genderSchema = z.enum(GENDERS)

export const pinSchema = z.string().regex(/^\d{4,8}$/, 'PIN must be 4–8 digits')

export const wishlistSchema = z
  .string()
  .trim()
  .max(500, 'Keep the wishlist under 500 characters')

/**
 * Only https URLs or our own upload paths. Blocks `javascript:` and `data:`
 * URLs from ever reaching an <img src>.
 */
export const imageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) =>
      /^https:\/\/[^\s]+$/.test(value) || /^\/uploads\/[\w.-]+$/.test(value),
    'Image must be an https URL or an uploaded file',
  )
  .nullable()

export const objectIdSchema = z.string().regex(/^[0-9a-f]{24}$/, 'Invalid id')

export const slugSchema = z
  .string()
  .regex(/^[a-z0-9-]{1,48}$/, 'Invalid participant')
