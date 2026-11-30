import { randomUUID } from 'node:crypto'
import { inject } from 'vitest'
import { hashSecret } from '../src/server/password.server'

export const TEST_ADMIN_EMAIL = 'admin@example.com'
export const TEST_ADMIN_PASSWORD = 'correct horse battery'

// Runs before each test file's imports, so env.server.ts parses these values.
// A fresh database per file keeps files independent when they run in parallel.
process.env.APP_URL = 'http://localhost:3000'
process.env.MONGODB_URI = inject('mongoUri')
process.env.MONGODB_DB = `test_${randomUUID().replaceAll('-', '')}`
process.env.SESSION_SECRET = 'test-secret-'.padEnd(48, 'x')
process.env.ADMIN_EMAIL = TEST_ADMIN_EMAIL
process.env.ADMIN_PASSWORD_HASH = await hashSecret(TEST_ADMIN_PASSWORD)
