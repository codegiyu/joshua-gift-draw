import { useEffect, useRef, useState } from 'react'
import { clockOffset, countdownParts } from '#/lib/countdown'

/**
 * Ticks toward gift day on the server's clock (corrected for a wrong phone
 * clock). Renders a stable placeholder until mounted so SSR and the first
 * client render match. Phase 6 replaces this with the flip-clock.
 */
export function Countdown({
  giftDayAt,
  serverNow,
  onDone,
}: {
  giftDayAt: string
  serverNow: string
  onDone?: () => void
}) {
  const offset = useRef<number | null>(null)
  const [now, setNow] = useState<number | null>(null)
  const fired = useRef(false)

  useEffect(() => {
    offset.current = clockOffset(serverNow, Date.now())
    const tick = () => setNow(Date.now() + (offset.current ?? 0))
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [serverNow])

  const target = new Date(giftDayAt).getTime()
  const parts = now === null ? null : countdownParts(target, now)

  useEffect(() => {
    if (parts?.done && !fired.current) {
      fired.current = true
      onDone?.()
    }
  }, [parts?.done, onDone])

  const units: Array<[string, number | null]> = [
    ['days', parts?.days ?? null],
    ['hours', parts?.hours ?? null],
    ['mins', parts?.minutes ?? null],
    ['secs', parts?.seconds ?? null],
  ]

  return (
    <div
      role="timer"
      aria-label="Time until gift day"
      className="flex justify-center gap-2.5"
    >
      {units.map(([label, value]) => (
        <div
          key={label}
          className="w-16 rounded-xl bg-card py-3 text-center shadow-paper"
        >
          <span className="block font-display text-[28px] leading-none font-semibold tabular-nums">
            {value === null ? '–' : String(value).padStart(2, '0')}
          </span>
          <span className="mt-1 block text-[11px] font-semibold tracking-[0.12em] text-ink-faint uppercase">
            {label}
          </span>
        </div>
      ))}
    </div>
  )
}
