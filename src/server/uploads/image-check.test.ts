import { describe, expect, it } from 'vitest'
import { detectImageType } from './image-check'

const bytes = (...values: Array<number>) => new Uint8Array(values)
const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0))

describe('detectImageType', () => {
  it('recognises jpeg, png and webp by their magic bytes', () => {
    expect(detectImageType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg')
    expect(
      detectImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0)),
    ).toBe('image/png')
    expect(
      detectImageType(
        bytes(...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WEBPVP8 ')),
      ),
    ).toBe('image/webp')
  })

  it('rejects anything else, including SVG and HTML pretending to be images', () => {
    expect(
      detectImageType(
        bytes(...ascii('<svg xmlns="http://www.w3.org/2000/svg">')),
      ),
    ).toBeNull()
    expect(detectImageType(bytes(...ascii('<html><script>')))).toBeNull()
    expect(
      detectImageType(bytes(...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WAVE'))),
    ).toBeNull()
    expect(detectImageType(bytes())).toBeNull()
  })
})
