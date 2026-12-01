import { Avatar } from '#/components/ui/Avatar'
import type { PublicParticipant } from './types'

export function WhoAreYou({
  participants,
  onPick,
}: {
  participants: Array<PublicParticipant>
  onPick: (participant: PublicParticipant) => void
}) {
  if (participants.length === 0) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-card p-8 text-center shadow-paper">
        <p className="font-display text-xl font-semibold">
          Nobody’s in the hat yet
        </p>
        <p className="mt-2 text-ink-soft">
          The organiser is still adding the family. Check back soon.
        </p>
      </div>
    )
  }

  return (
    <section aria-labelledby="who-title" className="mx-auto w-full max-w-xl">
      <h2
        id="who-title"
        className="text-center font-display text-[32px] leading-tight font-semibold tracking-tight"
      >
        Who are you?
      </h2>
      <p className="mt-2 text-center text-ink-soft">
        Tap your photo to sign in.
      </p>
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {participants.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPick(p)}
              className="flex w-full flex-col items-center gap-3 rounded-2xl bg-card px-3 py-5 shadow-paper transition-[transform,box-shadow] duration-150 ease-(--ease-out-soft) hover:shadow-lift active:scale-[0.97]"
            >
              <Avatar name={p.name} imageUrl={p.imageUrl} size={88} />
              <span className="text-[17px] font-semibold">{p.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
