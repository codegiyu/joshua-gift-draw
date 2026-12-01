/**
 * Renders every favicon and app icon in public/ from assets/icon.svg.
 * Re-run after editing the SVG: npm run icons
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'

const source = await readFile('assets/icon.svg', 'utf8')

const render = (svg: string, size: number): Buffer =>
  new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()

/** Square background (no rounded corners): iOS and Android apply their own mask. */
const fullBleed = source.replace('rx="14" ', '')

/** Android "maskable" icons may be cropped to a circle: shrink the art into the safe zone. */
const maskable = fullBleed.replace(
  /(<rect width="64" height="64" fill="#d6335c"\/>)([\s\S]*)<\/svg>/,
  '$1<g transform="translate(32 32) scale(0.78) translate(-32 -32)">$2</g></svg>',
)
if (maskable === fullBleed)
  throw new Error('icon.svg background rect not found')

/** An .ico file can simply wrap a PNG (supported by every current browser). */
function pngToIco(png: Buffer, size: number): Buffer {
  const header = Buffer.alloc(22)
  header.writeUInt16LE(1, 2) // type: icon
  header.writeUInt16LE(1, 4) // one image
  header.writeUInt8(size, 6)
  header.writeUInt8(size, 7)
  header.writeUInt16LE(1, 10) // colour planes
  header.writeUInt16LE(32, 12) // bits per pixel
  header.writeUInt32LE(png.length, 14)
  header.writeUInt32LE(header.length, 18)
  return Buffer.concat([header, png])
}

await mkdir('public', { recursive: true })
await Promise.all([
  writeFile('public/icon.svg', source),
  writeFile('public/favicon.ico', pngToIco(render(source, 32), 32)),
  writeFile('public/apple-touch-icon.png', render(fullBleed, 180)),
  writeFile('public/icon-192.png', render(source, 192)),
  writeFile('public/icon-512.png', render(source, 512)),
  writeFile('public/icon-maskable-512.png', render(maskable, 512)),
])
console.log('Icons written to public/')
