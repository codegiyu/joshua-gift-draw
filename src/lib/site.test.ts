import { describe, expect, it } from 'vitest'
import { giftDayLabel, pageTitle, shareImageUrl } from './site'

describe('share metadata', () => {
  it('builds page titles from one pattern', () => {
    expect(pageTitle('Draw your name')).toBe(
      'Draw your name · Joshua Gift Draw',
    )
  })

  it('shows a fixed Lagos date, not a countdown', () => {
    // 23:30 UTC on the 24th is already the 25th in Lagos.
    expect(giftDayLabel('2026-12-24T23:30:00.000Z')).toBe(
      'Gift day: Friday 25 December',
    )
    expect(giftDayLabel(null)).toBe('Gift day is coming')
  })

  it('changes the image URL when the gift day moves', () => {
    const base = { appUrl: 'https://draw.example.com/' }
    const a = shareImageUrl({ ...base, giftDayAt: '2026-12-24T17:00:00.000Z' })
    const b = shareImageUrl({ ...base, giftDayAt: '2026-12-26T17:00:00.000Z' })
    expect(a).toMatch(/^https:\/\/draw\.example\.com\/og\.png\?v=\d+$/)
    expect(a).not.toBe(b)
    expect(shareImageUrl({ ...base, giftDayAt: null })).toMatch(/v=0$/)
  })
})
