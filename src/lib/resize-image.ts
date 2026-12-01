/**
 * Browser-only: centre-crops a photo to a square and scales it to `size` px,
 * so phones upload ~50–150 KB instead of a 5 MB camera original. Prefers WebP;
 * falls back to JPEG where the browser can't encode WebP (older Safari).
 */
export async function resizeToSquare(file: File, size = 512): Promise<Blob> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  })
  try {
    const side = Math.min(bitmap.width, bitmap.height)
    const sx = (bitmap.width - side) / 2
    const sy = (bitmap.height - side) / 2
    const target = Math.min(size, side)

    const canvas = document.createElement('canvas')
    canvas.width = target
    canvas.height = target
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas is not available')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, target, target)

    const encode = (type: string) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85))
    const webp = await encode('image/webp')
    if (webp?.type === 'image/webp') return webp
    const jpeg = await encode('image/jpeg')
    if (!jpeg) throw new Error('Could not process that photo')
    return jpeg
  } finally {
    bitmap.close()
  }
}
