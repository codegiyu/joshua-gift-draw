import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { PASSWORD_HASH_PATTERN } from './env.schema'

const KEY_LENGTH = 64
const SALT_BYTES = 16

function deriveKey(secret: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(secret, salt, KEY_LENGTH, (error, key) => {
      if (error) reject(error)
      else resolve(key)
    })
  })
}

/** Hashes a password or PIN into `scrypt:<salt hex>:<hash hex>`. */
export async function hashSecret(secret: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES)
  const key = await deriveKey(secret, salt)
  return `scrypt:${salt.toString('hex')}:${key.toString('hex')}`
}

/** Constant-time check. Returns false (never throws) for malformed stored hashes. */
export async function verifySecret(
  secret: string,
  stored: string,
): Promise<boolean> {
  if (!PASSWORD_HASH_PATTERN.test(stored)) return false
  const [, saltHex, hashHex] = stored.split(':')
  const expected = Buffer.from(hashHex, 'hex')
  const actual = await deriveKey(secret, Buffer.from(saltHex, 'hex'))
  return timingSafeEqual(actual, expected)
}
