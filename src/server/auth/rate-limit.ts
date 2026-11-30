/**
 * In-memory fixed-window limiter. Fine for a single Node process on one VPS;
 * would need Redis (or Mongo) if the app ever ran more than one instance.
 */
export interface RateLimiter {
  hit: (key: string) => { allowed: boolean; retryAfterMs: number }
}

export function createRateLimiter(options: {
  limit: number
  windowMs: number
  now?: () => number
  /** Caps memory if someone sprays requests from many IPs. */
  maxKeys?: number
}): RateLimiter {
  const { limit, windowMs, now = Date.now, maxKeys = 10_000 } = options
  const windows = new Map<string, { count: number; resetAt: number }>()

  return {
    hit(key) {
      const t = now()
      let entry = windows.get(key)
      if (!entry || entry.resetAt <= t) {
        if (windows.size >= maxKeys) {
          for (const [k, v] of windows) if (v.resetAt <= t) windows.delete(k)
          if (windows.size >= maxKeys) windows.clear()
        }
        entry = { count: 0, resetAt: t + windowMs }
        windows.set(key, entry)
      }
      entry.count += 1
      return entry.count <= limit
        ? { allowed: true, retryAfterMs: 0 }
        : { allowed: false, retryAfterMs: entry.resetAt - t }
    },
  }
}
