/** Photos are exported at this size: sharp on phones, and only ~30–80 KB. */
export const PHOTO_SIZE = 512

export interface CropArea {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Turns the cropper's pixel area into a whole-pixel square that lies fully
 * inside the image (rounding can otherwise spill a pixel past the edge).
 */
export function squareArea(
  area: CropArea,
  imageWidth: number,
  imageHeight: number,
): CropArea {
  const side = Math.max(
    1,
    Math.min(
      Math.round(Math.min(area.width, area.height)),
      imageWidth,
      imageHeight,
    ),
  )
  const clamp = (value: number, max: number) =>
    Math.min(Math.max(Math.round(value), 0), max)
  return {
    x: clamp(area.x, imageWidth - side),
    y: clamp(area.y, imageHeight - side),
    width: side,
    height: side,
  }
}

/**
 * Browser only: cuts the chosen square out of a photo and scales it down (never
 * up). Prefers WebP; falls back to JPEG where the browser can't encode WebP.
 */
export async function cropToSquare(file: File, area: CropArea): Promise<Blob> {
  // 'from-image' applies the camera's rotation, matching what the cropper showed.
  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  })
  try {
    const source = squareArea(area, bitmap.width, bitmap.height)
    const target = Math.min(PHOTO_SIZE, source.width)

    const canvas = document.createElement('canvas')
    canvas.width = target
    canvas.height = target
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas is not available')
    // JPEG has no transparency; give see-through PNGs a white backing.
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, target, target)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(
      bitmap,
      source.x,
      source.y,
      source.width,
      source.height,
      0,
      0,
      target,
      target,
    )

    const encode = (type: string) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.86))
    const webp = await encode('image/webp')
    if (webp?.type === 'image/webp') return webp
    const jpeg = await encode('image/jpeg')
    if (!jpeg) throw new Error('Could not process that photo')
    return jpeg
  } finally {
    bitmap.close()
  }
}
