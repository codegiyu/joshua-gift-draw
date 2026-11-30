/**
 * Prints a scrypt hash for ADMIN_PASSWORD_HASH.
 * Usage: npm run hash-password   (prompts, so the password stays out of shell history)
 */
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { hashSecret } from '../src/server/password.server'

const rl = createInterface({ input: stdin, output: stdout })
const password = await rl.question('Password to hash: ')
rl.close()

if (password.length < 10) {
  console.error('Use at least 10 characters.')
  process.exit(1)
}

console.log(`\nADMIN_PASSWORD_HASH=${await hashSecret(password)}`)
