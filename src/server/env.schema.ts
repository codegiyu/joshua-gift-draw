import { z } from 'zod'

/**
 * Password hashes use node:crypto scrypt in the format `scrypt:<salt hex>:<hash hex>`.
 * Deliberately avoids bcrypt's `$2b$...` format: `$` gets expanded by dotenv-expand
 * (Vite) and by Docker/Coolify env interpolation, silently corrupting the hash.
 */
export const PASSWORD_HASH_PATTERN = /^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/

export const envSchema = z.object({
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
