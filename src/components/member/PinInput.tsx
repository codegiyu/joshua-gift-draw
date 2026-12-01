import { motion, useAnimate } from 'motion/react'
import { useEffect, useId } from 'react'
import { playSound } from '#/lib/sound'

const MAX = 8

/**
 * PIN dots with a real input on top, so taps open the number pad. Each digit
 * sounds a little higher than the last; the dots shake on a new error.
 */
export function PinInput({
  value,
  onChange,
  error,
}: {
  value: string
  onChange: (next: string) => void
  error: string | null
}) {
  const errorId = useId()
  const [dotsRef, animate] = useAnimate()
  const dots = Math.max(4, value.length)

  useEffect(() => {
    if (!error) return
    void animate(
      dotsRef.current,
      { x: [0, -10, 10, -6, 6, 0] },
      { duration: 0.36 },
    )
  }, [error, animate, dotsRef])

  return (
    <>
      <label className="relative mx-auto block w-fit cursor-text rounded-xl focus-within:ring-2 focus-within:ring-marigold/60">
        <span className="sr-only">PIN</span>
        <div
          ref={dotsRef}
          className="flex justify-center gap-3 px-2 py-3"
          aria-hidden
        >
          {Array.from({ length: dots }, (_, i) => (
            <motion.span
              key={i}
              animate={{ scale: i < value.length ? 1 : 0.7 }}
              transition={{ type: 'spring', stiffness: 500, damping: 20 }}
              className={`size-5 rounded-full ${i < value.length ? 'bg-marigold' : 'border-2 border-moon-faint'}`}
            />
          ))}
        </div>
        <input
          value={value}
          onChange={(event) => {
            const next = event.target.value.replace(/\D/g, '').slice(0, MAX)
            if (next.length > value.length) playSound('key', next.length * 2)
            else if (next.length < value.length) playSound('erase')
            onChange(next)
          }}
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="absolute inset-0 h-full w-full cursor-text rounded-xl text-transparent caret-transparent opacity-0"
        />
      </label>
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-3 text-[15px] font-medium text-hibiscus-soft"
        >
          {error}
        </p>
      ) : null}
    </>
  )
}
