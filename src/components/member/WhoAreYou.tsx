import { motion } from 'motion/react'
import { Avatar } from '#/components/ui/Avatar'
import { sfx } from '#/lib/sound'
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
      <div className="mx-auto max-w-md rounded-[28px] bg-night-2 p-8 text-center">
        <p className="font-play text-2xl font-extrabold">
          Nobody’s in the hat yet
        </p>
        <p className="mt-2 text-moon-soft">
          The organiser is still adding the family. Check back soon.
        </p>
      </div>
    )
  }

  return (
    <section aria-labelledby="who-title" className="mx-auto w-full max-w-xl">
      <h2
        id="who-title"
        className="text-center font-play text-[40px] leading-none font-extrabold tracking-tight"
      >
        Who are you?
      </h2>
      <p className="mt-3 text-center text-moon-soft">
        Tap your photo to sign in.
      </p>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
        {participants.map((p, i) => (
          <motion.li
            key={p.id}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              delay: 0.04 * i,
              type: 'spring',
              stiffness: 320,
              damping: 24,
            }}
          >
            <button
              type="button"
              onClick={() => {
                sfx.tap()
                onPick(p)
              }}
              className="group flex w-full flex-col items-center gap-3 rounded-3xl py-3 transition-transform duration-150 ease-(--ease-out-soft) active:scale-95"
            >
              <span className="rounded-full p-1 ring-2 ring-white/10 transition-[box-shadow,transform] duration-200 ease-(--ease-out-soft) group-hover:-translate-y-1 group-hover:ring-marigold group-focus-visible:ring-marigold">
                <Avatar
                  name={p.name}
                  imageUrl={p.imageUrl}
                  size={96}
                  tone="party"
                />
              </span>
              <span className="font-play text-xl font-bold">{p.name}</span>
            </button>
          </motion.li>
        ))}
      </ul>
    </section>
  )
}
