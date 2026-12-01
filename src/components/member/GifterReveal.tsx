import { useState } from 'react'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import type { PublicParticipant } from './types'

/** After the reveal (gift day, or early by the organiser): tap to find out who drew you. */
export function GifterReveal({ gifter }: { gifter: PublicParticipant | null }) {
  const [shown, setShown] = useState(false)

  return (
    <section
      aria-labelledby="gifter-title"
      className="mx-auto max-w-sm rounded-2xl bg-card px-6 py-8 text-center shadow-lift"
    >
      <p className="text-[11px] font-semibold tracking-[0.14em] text-ribbon uppercase">
        The big reveal
      </p>
      <h2
        id="gifter-title"
        className="mt-2 font-display text-[28px] font-semibold tracking-tight"
      >
        Your secret gifter is…
      </h2>
      {!gifter ? (
        <p className="mt-4 text-ink-soft">
          Nobody drew you this time. Ask the organiser.
        </p>
      ) : shown ? (
        <div className="mt-5" aria-live="polite">
          <div className="flex justify-center">
            <Avatar name={gifter.name} imageUrl={gifter.imageUrl} size={112} />
          </div>
          <p className="mt-3 font-display text-[36px] leading-none font-semibold tracking-tight">
            {gifter.name}
          </p>
        </div>
      ) : (
        <Button
          variant="primary"
          className="mt-6 h-12 px-6 text-base"
          onClick={() => setShown(true)}
        >
          Reveal
        </Button>
      )}
    </section>
  )
}
