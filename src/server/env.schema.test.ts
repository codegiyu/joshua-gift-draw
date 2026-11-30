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

  it('rejects a non-mongo URI', () => {
    expect(() =>
      parseEnv({ ...valid, MONGODB_URI: 'postgres://localhost' }),
    ).toThrow(/MONGODB_URI/)
  })
})
