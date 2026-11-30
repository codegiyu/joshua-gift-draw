import { parseEnv } from './env.schema'

/** Validated once at module load; importing this file throws on bad config. */
export const env = parseEnv(process.env)
