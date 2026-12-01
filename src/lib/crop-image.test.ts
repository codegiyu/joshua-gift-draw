import { describe, expect, it } from 'vitest'
import { squareArea } from './crop-image'

describe('squareArea', () => {
  it('rounds to whole pixels', () => {
    expect(
      squareArea({ x: 10.4, y: 20.6, width: 300.2, height: 300.2 }, 800, 600),
    ).toEqual({ x: 10, y: 21, width: 300, height: 300 })
  })

  it('never reaches past the image edges', () => {
    expect(
      squareArea({ x: 500.6, y: -0.4, width: 300, height: 300 }, 800, 600),
    ).toEqual({ x: 500, y: 0, width: 300, height: 300 })
  })

  it('shrinks an oversized area to the shorter side', () => {
    expect(
      squareArea({ x: -5, y: -5, width: 900, height: 900 }, 800, 600),
    ).toEqual({ x: 0, y: 0, width: 600, height: 600 })
  })

  it('stays square if the two sides differ by rounding', () => {
    const area = squareArea({ x: 0, y: 0, width: 201, height: 199.6 }, 400, 400)
    expect(area.width).toBe(area.height)
  })
})
