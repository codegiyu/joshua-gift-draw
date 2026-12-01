import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { drawMyGiftee } from '#/server/functions/member.functions'
import type { Giftee } from './types'

const TILTS = [-7, 4, -3, 6, -5, 2, -4, 5, -2, 7, -6, 3]

/**
 * Folded slips to choose from. They're blank and the count is fixed at
 * (members - 1), so the table never hints at who has already been drawn.
 * The slip tapped is pure theatre: the server picks the name.
 */
export function DrawTable({
  total,
  onDrawn,
}: {
  total: number
  onDrawn: (giftee: Giftee) => void
}) {
  const draw = useServerFn(drawMyGiftee)
  const [picked, setPicked] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const slips = Math.max(total - 1, 2)

  async function pick(index: number) {
    if (picked !== null) return
    setPicked(index)
    setError(null)
    try {
      const result = await draw()
      if (result.ok) onDrawn(result.giftee)
      else {
        setError(result.error)
        setPicked(null)
      }
    } catch {
      setError(
        'Couldn’t reach the server. Check your connection and try again.',
      )
      setPicked(null)
    }
  }

  return (
    <section aria-labelledby="draw-title" className="text-center">
      <h2
        id="draw-title"
        className="font-display text-[28px] font-semibold tracking-tight"
      >
        Pick a slip
      </h2>
      <p className="mt-1 text-ink-soft">
        Whoever you unfold is who you’re buying for.
      </p>
      <ul className="mx-auto mt-8 flex max-w-md flex-wrap justify-center gap-4">
        {Array.from({ length: slips }, (_, i) => (
          <li key={i}>
            <button
              type="button"
              aria-label={`Slip ${i + 1}`}
              disabled={picked !== null}
              onClick={() => pick(i)}
              style={{ rotate: `${TILTS[i % TILTS.length]}deg` }}
              className={`relative h-24 w-18 rounded-md bg-kraft shadow-paper transition-[transform,opacity] duration-200 ease-(--ease-out-soft) enabled:hover:-translate-y-1 enabled:active:scale-95 ${
                picked === null ? '' : picked === i ? 'scale-110' : 'opacity-40'
              }`}
            >
              <span
                aria-hidden
                className="absolute inset-x-2 top-1/2 h-px bg-kraft-deep/40"
              />
              {picked === i ? (
                <span className="absolute inset-0 grid place-items-center text-xs font-semibold text-ink-soft">
                  Unfolding…
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="mt-5 text-[15px] text-wine">
          {error}
        </p>
      ) : null}
    </section>
  )
}
