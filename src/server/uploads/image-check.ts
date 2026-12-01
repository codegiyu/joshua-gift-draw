/** Photos are resized in the browser to 512px before upload, so this is generous. */
export const MAX_UPLOAD_BYTES = 1_500_000

export type ImageType = 'image/webp' | 'image/jpeg' | 'image/png'

export const EXTENSIONS: Record<ImageType, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
}

/**
 * Sniffs the real type from magic bytes. The browser-supplied MIME type and
 * filename are ignored: both are attacker-controlled.
 */
export function detectImageType(bytes: Uint8Array): ImageType | null {
  const startsWith = (sig: Array<number>, offset = 0) =>
    sig.every((b, i) => bytes[offset + i] === b)

  if (startsWith([0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return 'image/png'
  // "RIFF" .... "WEBP"
  if (
    startsWith([0x52, 0x49, 0x46, 0x46]) &&
    startsWith([0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return 'image/webp'
  }
  return null
}
