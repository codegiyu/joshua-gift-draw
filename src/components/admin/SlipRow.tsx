/**
 * The draw's progress as paper slips: folded cream ones are still in the hat,
 * ticked ones have been drawn. Deliberately nameless, so glancing at the
 * dashboard reveals nothing about who drew whom.
 */
const TILTS = [-6, 3, -2, 5, -4, 2, -5, 4, -3, 6, -1, 3]

export function SlipRow({ total, drawn }: { total: number; drawn: number }) {
  if (total === 0) return null
  return (
    <ul
      aria-label={`${drawn} of ${total} slips drawn`}
      className="flex flex-wrap gap-3"
    >
      {Array.from({ length: total }, (_, i) => {
        const isDrawn = i < drawn
        return (
          <li
            key={i}
            style={{ rotate: `${TILTS[i % TILTS.length]}deg` }}
            className={`relative grid h-14 w-11 place-items-center rounded-[4px] transition-colors duration-300 ${
              isDrawn ? 'bg-leaf text-night' : 'bg-paper shadow-slip'
            }`}
          >
            {isDrawn ? (
              <svg
                aria-hidden
                viewBox="0 0 16 16"
                className="size-5"
                fill="none"
              >
                <path
                  d="M3.5 8.5l3 3 6-7"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-1/2 rounded-b-[4px] border-t border-night/15 bg-paper-shade"
              />
            )}
          </li>
        )
      })}
    </ul>
  )
}
