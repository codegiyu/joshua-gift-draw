import { describe, expect, it } from 'vitest'
import { shouldAutoReveal } from './status'

const giftDay = new Date('2026-12-24T18:00:00Z')
const before = new Date('2026-12-24T17:59:59Z')

describe('shouldAutoReveal', () => {
  it('reveals open or closed draws once gift day arrives', () => {
    expect(
      shouldAutoReveal({ status: 'closed', giftDayAt: giftDay }, giftDay),
    ).toBe(true)
    expect(
      shouldAutoReveal({ status: 'open', giftDayAt: giftDay }, giftDay),
    ).toBe(true)
  })

  it('waits until gift day', () => {
    expect(
      shouldAutoReveal({ status: 'closed', giftDayAt: giftDay }, before),
    ).toBe(false)
  })

  it('never reveals without a gift day, or a draw still in setup', () => {
    expect(
      shouldAutoReveal({ status: 'closed', giftDayAt: null }, giftDay),
    ).toBe(false)
    expect(
      shouldAutoReveal({ status: 'setup', giftDayAt: giftDay }, giftDay),
    ).toBe(false)
  })

  it('is a no-op for an already revealed draw', () => {
    expect(
      shouldAutoReveal({ status: 'revealed', giftDayAt: giftDay }, giftDay),
    ).toBe(false)
  })
})
