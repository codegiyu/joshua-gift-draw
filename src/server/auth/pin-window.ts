/**
 * Staying signed in lasts weeks, so seeing your match (or drawing one) also
 * needs the PIN to have been typed recently. Counted from when it was typed,
 * not from the last activity.
 */
export const PIN_WINDOW_MS = 5 * 60 * 1000

/** How long the last PIN entry still counts. 0 means ask again. */
export function pinTimeLeftMs(
  /** Seconds since the epoch, from the signed session. */
  pinAt: number | undefined,
  nowMs: number,
): number {
  if (pinAt === undefined) return 0 // sessions from before this rule
  const left = pinAt * 1000 + PIN_WINDOW_MS - nowMs
  // More than a full window left means a time in the future: don't trust it.
  return left > 0 && left <= PIN_WINDOW_MS + 1000
    ? Math.min(left, PIN_WINDOW_MS)
    : 0
}
