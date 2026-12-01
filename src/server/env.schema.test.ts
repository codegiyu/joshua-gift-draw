import { describe, expect, it } from 'vitest'
import { parseEnv } from './env.schema'

const validHash = `scrypt:${'a'.repeat(32)}:${'b'.repeat(128)}`

const valid = {
  APP_URL: 'http://localhost:3000',
  MONGODB_URI: 'mongodb://localhost:27017',
  SESSION_SECRET: 'x'.repeat(32),
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD_HASH: validHash,
}

describe('parseEnv', () => {
  it('accepts a complete config and applies defaults', () => {
    const env = parseEnv(valid)
    expect(env.MONGODB_DB).toBe('joshua-gift-draw')
    expect(env.NODE_ENV).toBe('development')
  })

  it('lists every missing variable in one error', () => {
    expect(() => parseEnv({})).toThrow(
      /APP_URL[\s\S]*MONGODB_URI[\s\S]*SESSION_SECRET[\s\S]*ADMIN_EMAIL[\s\S]*ADMIN_PASSWORD_HASH/,
    )
  })

  it('rejects a short session secret', () => {
    expect(() => parseEnv({ ...valid, SESSION_SECRET: 'short' })).toThrow(
      /SESSION_SECRET/,
    )
  })

  it('rejects a bcrypt hash, whose $ signs get mangled by env interpolation', () => {
    expect(() =>
      parseEnv({
        ...valid,
        ADMIN_PASSWORD_HASH:
          '$2b$12$abcdefghijklmnopqrstuuabcdefghijklmnopqrstuvwxyz01234',
      }),
    ).toThrow(/ADMIN_PASSWORD_HASH/)
  })

  const r2 = {
    R2_ACCOUNT_ID: 'a'.repeat(32),
    R2_ACCESS_KEY_ID: 'k'.repeat(32),
    R2_SECRET_ACCESS_KEY: 's'.repeat(64),
    R2_BUCKET: 'joshua-gift-draw',
    R2_PUBLIC_URL: 'https://pub-abc.r2.dev/',
  }

  it('accepts a full R2 config and trims the trailing slash', () => {
    expect(parseEnv({ ...valid, ...r2 }).R2_PUBLIC_URL).toBe(
      'https://pub-abc.r2.dev',
    )
  })

  it('treats empty R2 values as unset (uploads off)', () => {
    const env = parseEnv({ ...valid, R2_BUCKET: '', R2_PUBLIC_URL: '' })
    expect(env.R2_BUCKET).toBeUndefined()
  })

  it('names the missing R2 variables when only some are set', () => {
    expect(() => parseEnv({ ...valid, R2_BUCKET: 'joshua-gift-draw' })).toThrow(
      /R2_ACCOUNT_ID[\s\S]*R2_PUBLIC_URL/,
    )
  })

  it('rejects an http R2 public URL', () => {
    expect(() =>
      parseEnv({ ...valid, ...r2, R2_PUBLIC_URL: 'http://pub-abc.r2.dev' }),
    ).toThrow(/R2_PUBLIC_URL/)
  })

  it('rejects a non-mongo URI', () => {
    expect(() =>
      parseEnv({ ...valid, MONGODB_URI: 'postgres://localhost' }),
    ).toThrow(/MONGODB_URI/)
  })
})
