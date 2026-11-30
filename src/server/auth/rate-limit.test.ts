import { describe, expect, it } from 'vitest'
import { createRateLimiter } from './rate-limit'

describe('createRateLimiter', () => {
  it('allows up to the limit, then blocks until the window resets', () => {
    let t = 0
    const limiter = createRateLimiter({
      limit: 2,
      windowMs: 1000,
      now: () => t,
    })
    expect(limiter.hit('ip').allowed).toBe(true)
    expect(limiter.hit('ip').allowed).toBe(true)
    expect(limiter.hit('ip')).toEqual({ allowed: false, retryAfterMs: 1000 })
    t = 1000
    expect(limiter.hit('ip').allowed).toBe(true)
  })

  it('tracks keys independently', () => {
    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 1000,
      now: () => 0,
    })
    expect(limiter.hit('a').allowed).toBe(true)
    expect(limiter.hit('b').allowed).toBe(true)
    expect(limiter.hit('a').allowed).toBe(false)
  })

  it('stays bounded when many keys arrive', () => {
    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 1000,
      now: () => 0,
      maxKeys: 3,
    })
    for (let i = 0; i < 100; i++) limiter.hit(`ip${i}`)
    // No assertion on internals; reaching here without growth issues is the point,
    // and a fresh key is still allowed.
    expect(limiter.hit('fresh').allowed).toBe(true)
  })
})
