import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { clockOffset, countdownParts } from '#/lib/countdown'

/** One digit that flips down to its new value. */
function FlipDigit({ value }: { value: string }) {
  return (
    <span className="relative inline-block h-[1em] w-[0.62em] overflow-hidden [perspective:200px]">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          initial={{ y: '-60%', rotateX: 80, opacity: 0 }}
          animate={{ y: '0%', rotateX: 0, opacity: 1 }}
          exit={{ y: '60%', rotateX: -80, opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
          className="absolute inset-0 grid place-items-center"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

function Unit({ value, label }: { value: number | null; label: string }) {
  const text = value === null ? '––' : String(value).padStart(2, '0')
  return (
    <div className="flex flex-col items-center">
      <div className="relative flex rounded-2xl bg-night-2 px-2.5 py-2 font-play text-[34px] leading-none font-extrabold text-moon tabular-nums shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08),inset_0_-3px_0_rgb(0_0_0/0.25)] sm:text-[44px]">
        {/* the split line of a flip clock */}
        <span
          aria-hidden
          className="absolute inset-x-0 top-1/2 h-px bg-night/70"
        />
        {text.split('').map((digit, i) => (
          <FlipDigit key={i} value={digit} />
        ))}
      </div>
      <span className="mt-2 text-[13px] font-medium text-moon-soft">
        {label}
      </span>
    </div>
  )
}

/**
 * Flip-clock countdown on the server's clock (corrected for a wrong phone
 * clock). Shows dashes until mounted so SSR and hydration agree.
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
  const offset = useRef(0)
  const [now, setNow] = useState<number | null>(null)
  const fired = useRef(false)

  useEffect(() => {
    offset.current = clockOffset(serverNow, Date.now())
    const tick = () => setNow(Date.now() + offset.current)
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [serverNow])

  const parts =
    now === null ? null : countdownParts(new Date(giftDayAt).getTime(), now)

  useEffect(() => {
    if (parts?.done && !fired.current) {
      fired.current = true
      onDone?.()
    }
  }, [parts?.done, onDone])

  const label = parts
    ? `${parts.days} days, ${parts.hours} hours and ${parts.minutes} minutes until gift day`
    : 'Time until gift day'

  return (
    <div
      role="timer"
      aria-label={label}
      className="flex justify-center gap-2 sm:gap-3"
    >
      <Unit value={parts?.days ?? null} label="days" />
      <Unit value={parts?.hours ?? null} label="hours" />
      <Unit value={parts?.minutes ?? null} label="mins" />
      <Unit value={parts?.seconds ?? null} label="secs" />
    </div>
  )
}
