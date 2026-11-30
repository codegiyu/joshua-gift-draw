import { definePlugin } from 'nitro'
import { parseEnv } from '../env.schema'

/**
 * Nitro plugins run when the server boots, before any request. The Start
 * handler itself is loaded lazily, so this is the only reliable place to
 * refuse to start on bad config.
 */
export default definePlugin(() => {
  try {
    parseEnv(process.env)
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    console.error('Refusing to start. See .env.example.')
    process.exit(1)
  }
})
