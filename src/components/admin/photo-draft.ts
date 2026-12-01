/**
 * A member's photo while the form is open. A newly cropped photo is held in the
 * browser and only uploaded on Save, so cancelled edits leave nothing behind.
 */
export interface PhotoDraft {
  /** The stored photo, or null for none. Ignored while `pending` is set. */
  url: string | null
  pending: { source: File; blob: Blob; previewUrl: string } | null
}

export const storedPhoto = (url: string | null): PhotoDraft => ({
  url,
  pending: null,
})

export const MAX_SOURCE_BYTES = 25 * 1024 * 1024

/** Why a chosen file can't be used, or null if it can. */
export function rejectSourceFile(file: {
  type: string
  size: number
}): string | null {
  if (!file.type.startsWith('image/')) return 'Choose a photo file.'
  if (file.size > MAX_SOURCE_BYTES) {
    return 'That file is over 25 MB. Choose a smaller photo.'
  }
  return null
}
