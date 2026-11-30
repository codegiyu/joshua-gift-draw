export type DrawStatus = 'setup' | 'open' | 'closed' | 'revealed'

/**
 * The reveal opens automatically once gift day arrives, judged by the server's
 * clock. A draw that never opened stays in setup.
 */
export function shouldAutoReveal(
  draw: { status: DrawStatus; giftDayAt: Date | null },
  now: Date,
): boolean {
  return (
    (draw.status === 'open' || draw.status === 'closed') &&
    draw.giftDayAt !== null &&
    now.getTime() >= draw.giftDayAt.getTime()
  )
}
