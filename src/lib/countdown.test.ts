import { describe, expect, it } from 'vitest'
import { clockOffset, countdownParts } from './countdown'

const target = Date.UTC(2026, 11, 24, 17, 0, 0)

describe('countdownParts', () => {
  it('splits the remaining time', () => {
    const now = target - (2 * 86_400 + 3 * 3600 + 4 * 60 + 5) * 1000
    expect(countdownParts(target, now)).toEqual({
      days: 2,
      hours: 3,
      minutes: 4,
      seconds: 5,
      done: false,
    })
  })

  it('stops at zero and reports done', () => {
    expect(countdownParts(target, target + 5000)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      done: true,
    })
  })
})

describe('clockOffset', () => {
  it('corrects a phone whose clock runs a day fast', () => {
    const serverNow = Date.UTC(2026, 11, 1, 12)
    const deviceNow = serverNow + 86_400_000
    const offset = clockOffset(new Date(serverNow).toISOString(), deviceNow)
    expect(deviceNow + offset).toBe(serverNow)
  })
})
