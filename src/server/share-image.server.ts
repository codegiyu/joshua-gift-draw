import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'
import type { ReactNode } from 'react'
import displayFont from '@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff?inline'
import bodyFont from '@fontsource/instrument-sans/files/instrument-sans-latin-600-normal.woff?inline'
import { giftDayLabel } from '#/lib/site'

const WIDTH = 1200
const HEIGHT = 630

/** Satori takes React-element-shaped objects; this keeps the file plain TS. */
interface Node {
  type: 'div'
  props: {
    style: Record<string, string | number>
    children?: Array<Node> | string
  }
}
const box = (
  style: Node['props']['style'],
  children?: Node['props']['children'],
): Node => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children },
})
const at = (left: number, top: number, style: Node['props']['style']) =>
  box({ position: 'absolute', left, top, ...style })

const fromDataUrl = (url: string) =>
  Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')

const BULBS = ['#ffb627', '#ff4f79', '#2ec4a6', '#fff6e3', '#8f7cff']

/** A folded paper slip. */
const slip = (left: number, top: number, tilt: number) =>
  at(left, top, {
    width: 118,
    height: 84,
    borderRadius: 8,
    transform: `rotate(${tilt}deg)`,
    backgroundImage: 'linear-gradient(#fff6e3 50%, #f2e2c4 50%)',
    boxShadow: '0 18px 30px rgba(5, 2, 20, 0.5)',
  })

/** Gift box built from rectangles and two ribbon loops. */
const gift = (): Node =>
  box({ position: 'relative', width: 150, height: 130 }, [
    at(8, 52, {
      width: 134,
      height: 78,
      borderRadius: 10,
      background: '#ff4f79',
    }),
    at(0, 30, {
      width: 150,
      height: 32,
      borderRadius: 10,
      background: '#ff6b8e',
    }),
    at(64, 30, { width: 22, height: 100, background: '#ffb627' }),
    at(36, 2, {
      width: 38,
      height: 30,
      borderRadius: 19,
      border: '8px solid #ffb627',
    }),
    at(76, 2, {
      width: 38,
      height: 30,
      borderRadius: 19,
      border: '8px solid #ffb627',
    }),
  ])

/** No names or photos: this picture is visible to anyone who sees the link. */
function layout(giftDayAt: string | null): Node {
  return box(
    {
      width: WIDTH,
      height: HEIGHT,
      position: 'relative',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#f1ecff',
      backgroundColor: '#1b1440',
      backgroundImage:
        'radial-gradient(circle at 50% 0%, #34287a 0%, #1b1440 70%)',
    },
    [
      ...Array.from({ length: 15 }, (_, i) =>
        at(32 + i * 80, 26 + (i % 5 === 2 ? 22 : (i % 2) * 11), {
          width: 16,
          height: 22,
          borderRadius: 11,
          background: BULBS[i % BULBS.length],
          boxShadow: `0 0 22px 6px ${BULBS[i % BULBS.length]}55`,
        }),
      ),
      slip(70, 150, -14),
      slip(130, 420, 10),
      slip(1010, 170, 12),
      slip(950, 440, -9),
      box({ marginTop: 40 }, [gift()]),
      box(
        {
          flexDirection: 'column',
          alignItems: 'center',
          marginTop: 22,
          fontFamily: 'Bricolage',
          fontSize: 92,
          lineHeight: 0.98,
          letterSpacing: -3,
        },
        [box({}, 'Joshua Family'), box({}, 'Gift Draw')],
      ),
      box(
        {
          marginTop: 30,
          padding: '14px 34px',
          borderRadius: 999,
          background: '#ffb627',
          color: '#1b1440',
          fontFamily: 'Instrument',
          fontSize: 34,
        },
        giftDayLabel(giftDayAt),
      ),
    ],
  )
}

async function render(
  giftDayAt: string | null,
): Promise<Uint8Array<ArrayBuffer>> {
  // Satori's types ask for React nodes but it accepts this plain shape.
  const svg = await satori(layout(giftDayAt) as unknown as ReactNode, {
    width: WIDTH,
    height: HEIGHT,
    fonts: [
      { name: 'Bricolage', data: fromDataUrl(displayFont), weight: 800 },
      { name: 'Instrument', data: fromDataUrl(bodyFont), weight: 600 },
    ],
  })
  // Text is already paths, so skip the slow scan of system fonts.
  const resvg = new Resvg(svg, { font: { loadSystemFonts: false } })
  return new Uint8Array(resvg.render().asPng())
}

let cached: { key: string; image: Promise<Uint8Array<ArrayBuffer>> } | undefined

/**
 * Rendering is CPU work on a public URL, so the latest picture is kept in
 * memory. The key comes from the database, never from the request.
 */
export function shareImage(
  giftDayAt: string | null,
): Promise<Uint8Array<ArrayBuffer>> {
  const key = giftDayLabel(giftDayAt)
  if (cached?.key !== key) {
    const image = render(giftDayAt).catch((error: unknown) => {
      cached = undefined
      throw error
    })
    cached = { key, image }
  }
  return cached.image
}
