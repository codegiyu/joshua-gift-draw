import { z } from 'zod'

/**
 * Password hashes use node:crypto scrypt in the format `scrypt:<salt hex>:<hash hex>`.
 * Deliberately avoids bcrypt's `$2b$...` format: `$` gets expanded by dotenv-expand
 * (Vite) and by Docker/Coolify env interpolation, silently corrupting the hash.
 */
export const PASSWORD_HASH_PATTERN = /^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/

/** Coolify and .env files often hold `KEY=` for unset values; treat those as missing. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional())

const R2_KEYS = [
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET',
  'R2_PUBLIC_URL',
] as const

export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    /** Public origin, used for absolute URLs in share previews (og:image etc). */
    APP_URL: z.url(),
    MONGODB_URI: z
      .string()
      .regex(
        /^mongodb(\+srv)?:\/\//,
        'must start with mongodb:// or mongodb+srv://',
      ),
    MONGODB_DB: z.string().min(1).default('joshua-gift-draw'),
    /** Signs session cookies. Generate with `openssl rand -base64 48`. */
    SESSION_SECRET: z.string().min(32, 'must be at least 32 characters'),
    ADMIN_EMAIL: z.email(),
    ADMIN_PASSWORD_HASH: z
      .string()
      .regex(
        PASSWORD_HASH_PATTERN,
        'must be a scrypt hash; generate one with `npm run hash-password`',
      ),
    // Cloudflare R2 for member photos. All five or none: without them, photo
    // uploads are switched off and the admin can paste an https image URL instead.
    R2_ACCOUNT_ID: optional(
      z.string().regex(/^[0-9a-f]{32}$/, 'must be the 32-character account id'),
    ),
    R2_ACCESS_KEY_ID: optional(z.string().min(16)),
    R2_SECRET_ACCESS_KEY: optional(z.string().min(32)),
    R2_BUCKET: optional(
      z
        .string()
        .regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/, 'invalid bucket name'),
    ),
    /** Public base URL of the bucket (r2.dev or custom domain). */
    R2_PUBLIC_URL: optional(
      z
        .url({ protocol: /^https$/ })
        .transform((url) => url.replace(/\/+$/, '')),
    ),
  })
  .superRefine((env, ctx) => {
    const missing = R2_KEYS.filter((key) => env[key] === undefined)
    if (missing.length > 0 && missing.length < R2_KEYS.length) {
      for (const key of missing) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: 'required when any R2_* variable is set',
        })
      }
    }
  })

export type Env = z.infer<typeof envSchema>

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source)
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    throw new Error(`Invalid environment variables:\n${issues}`)
  }
  return result.data
}
