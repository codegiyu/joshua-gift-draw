import { describe, expect, it } from 'vitest'
import { MAX_SOURCE_BYTES, rejectSourceFile } from './photo-draft'

describe('rejectSourceFile', () => {
  it('accepts ordinary photos', () => {
    expect(rejectSourceFile({ type: 'image/jpeg', size: 5_000_000 })).toBeNull()
  })

  it('rejects non-images and enormous files', () => {
    expect(rejectSourceFile({ type: 'application/pdf', size: 10 })).toMatch(
      /photo file/,
    )
    expect(
      rejectSourceFile({ type: 'image/png', size: MAX_SOURCE_BYTES + 1 }),
    ).toMatch(/25 MB/)
  })
})
