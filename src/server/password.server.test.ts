import { describe, expect, it } from 'vitest'
import { PASSWORD_HASH_PATTERN } from './env.schema'
import { hashSecret, verifySecret } from './password.server'

describe('hashSecret / verifySecret', () => {
  it('produces a hash the env schema accepts', async () => {
    expect(await hashSecret('correct horse')).toMatch(PASSWORD_HASH_PATTERN)
  })

  it('salts, so the same secret hashes differently', async () => {
    expect(await hashSecret('1234')).not.toBe(await hashSecret('1234'))
  })

  it('verifies the right secret and rejects a wrong one', async () => {
    const stored = await hashSecret('1234')
    expect(await verifySecret('1234', stored)).toBe(true)
    expect(await verifySecret('1235', stored)).toBe(false)
  })

  it('returns false for a malformed stored hash instead of throwing', async () => {
    expect(await verifySecret('1234', 'not-a-hash')).toBe(false)
  })
})
