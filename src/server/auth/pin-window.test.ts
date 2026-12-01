import { describe, expect, it } from 'vitest'
import { PIN_WINDOW_MS, pinTimeLeftMs } from './pin-window'

const now = Date.UTC(2026, 11, 1, 12)
const secondsAgo = (s: number) => now / 1000 - s

describe('pinTimeLeftMs', () => {
  it('counts down from when the PIN was typed', () => {
    expect(pinTimeLeftMs(secondsAgo(0), now)).toBe(PIN_WINDOW_MS)
    expect(pinTimeLeftMs(secondsAgo(60), now)).toBe(PIN_WINDOW_MS - 60_000)
  })

  it('asks again once the window has passed', () => {
    expect(pinTimeLeftMs(secondsAgo(PIN_WINDOW_MS / 1000), now)).toBe(0)
    expect(pinTimeLeftMs(secondsAgo(86_400), now)).toBe(0)
  })

  it('asks sessions without a PIN time, or with one in the future', () => {
    expect(pinTimeLeftMs(undefined, now)).toBe(0)
    expect(pinTimeLeftMs(secondsAgo(-3600), now)).toBe(0)
  })
})
