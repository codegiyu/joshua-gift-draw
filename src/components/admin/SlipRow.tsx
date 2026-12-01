/**
 * The draw's progress as paper slips: folded ones are still in the hat,
 * stamped ones have been drawn. Deliberately nameless, so glancing at the
 * dashboard reveals nothing about who drew whom.
 */
const TILTS = [-6, 3, -2, 5, -4, 2, -5, 4, -3, 6, -1, 3]

export function SlipRow({ total, drawn }: { total: number; drawn: number }) {
  if (total === 0) return null
  return (
    <ul
      aria-label={`${drawn} of ${total} slips drawn`}
      className="flex flex-wrap gap-2.5"
    >
      {Array.from({ length: total }, (_, i) => {
        const isDrawn = i < drawn
        return (
          <li
            key={i}
            style={{ rotate: `${TILTS[i % TILTS.length]}deg` }}
            className={`relative h-12 w-9 rounded-[3px] transition-[background-color,transform] duration-300 ease-(--ease-out-soft) ${
              isDrawn
                ? 'bg-card shadow-paper'
                : 'bg-kraft shadow-[0_1px_0_rgb(43_33_24/0.12)]'
            }`}
          >
            {/* fold crease */}
            <span
              aria-hidden
              className={`absolute inset-x-1 top-1/2 h-px ${isDrawn ? 'bg-line' : 'bg-kraft-deep/40'}`}
            />
            {isDrawn ? (
              <span
                aria-hidden
                className="absolute inset-0 m-auto grid size-6 place-items-center rounded-full border-[1.5px] border-pine/70 text-pine"
              >
                <svg viewBox="0 0 16 16" className="size-3.5" fill="none">
                  <path
                    d="M3.5 8.5l3 3 6-7"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
