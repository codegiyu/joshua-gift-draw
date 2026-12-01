/**
 * Playwright's web server: starts a throwaway mongo:8 container, seeds the
 * family (PIN 1234 each) with the draw open, then runs the production build.
 * The container is labelled so global teardown can remove it even if this
 * process is killed without cleanup.
 */
import { execFileSync, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { E2E_ADMIN_PASSWORD } from '../e2e/admin-credentials'

const PORT = process.env.E2E_PORT ?? '3200'
export const E2E_LABEL = 'joshua-gift-draw-e2e'

const containerId = execFileSync(
  'docker',
  [
    'run',
    '-d',
    '--rm',
    '--label',
    E2E_LABEL,
    '-p',
    '127.0.0.1::27017',
    'mongo:8',
  ],
  { encoding: 'utf8' },
).trim()
const port = execFileSync('docker', ['port', containerId, '27017/tcp'], {
  encoding: 'utf8',
})
  .trim()
  .split('\n')[0]
  .split(':')
  .pop()

const { hashSecret } = await import('../src/server/password.server')

const env = {
  ...process.env,
  NODE_ENV: 'test',
  HOST: '127.0.0.1',
  PORT,
  APP_URL: `http://localhost:${PORT}`,
  MONGODB_URI: `mongodb://127.0.0.1:${port}`,
  MONGODB_DB: 'joshua-gift-draw-e2e',
  SESSION_SECRET: randomBytes(48).toString('base64'),
  ADMIN_EMAIL: 'admin@example.test',
  // Only ever used by this throwaway local server.
  ADMIN_PASSWORD_HASH: await hashSecret(E2E_ADMIN_PASSWORD),
}
Object.assign(process.env, env)

// Wait for Mongo, then seed through the real services.
const { getMongoClient } = await import('../src/server/db.server')
for (let attempt = 0; ; attempt++) {
  try {
    await (await getMongoClient()).db('admin').command({ ping: 1 })
    break
  } catch (error) {
    if (attempt > 60) throw error
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
}
const { createParticipant } =
  await import('../src/server/services/participants.server')
const { openDraw, setGiftDay } =
  await import('../src/server/services/draw.server')
for (const name of ['Nawe', 'Mummy', 'Peace', 'Onyinye', 'Chinenye', 'Iya']) {
  await createParticipant({
    name,
    pin: '1234',
    imageUrl: null,
    gender: 'female',
    wishlist: `${name} likes surprises`,
  })
}
await setGiftDay(new Date(Date.now() + 10 * 86_400_000))
await openDraw()
await (await getMongoClient()).close()

const server = spawn(process.execPath, ['.output/server/index.mjs'], {
  env,
  stdio: 'inherit',
})

const stop = () => {
  server.kill()
  try {
    execFileSync('docker', ['stop', containerId], { stdio: 'ignore' })
  } catch {
    // Already gone; global teardown sweeps by label anyway.
  }
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
server.on('exit', stop)
