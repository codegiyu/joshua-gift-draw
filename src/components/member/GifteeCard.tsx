import { Avatar } from '#/components/ui/Avatar'
import type { Giftee } from './types'

/** The unfolded slip: who you're buying for, plus their wishlist. */
export function GifteeCard({
  giftee,
  fresh,
}: {
  giftee: Giftee
  fresh: boolean
}) {
  return (
    <section
      aria-labelledby="giftee-title"
      className="mx-auto max-w-sm rounded-2xl bg-card px-6 pt-8 pb-6 text-center shadow-lift"
    >
      <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-faint uppercase">
        {fresh ? 'You drew…' : 'You’re buying for'}
      </p>
      <div className="mt-4 flex justify-center">
        <Avatar name={giftee.name} imageUrl={giftee.imageUrl} size={128} />
      </div>
      <h2
        id="giftee-title"
        className="mt-4 font-display text-[40px] leading-none font-semibold tracking-tight"
      >
        {giftee.name}
      </h2>
      <p className="mt-3 text-[15px] text-ink-soft">
        Shh. This one stays between you and the hat.
      </p>

      <div className="mt-6 rounded-xl bg-well p-4 text-left">
        <p className="text-[13px] font-semibold text-ink-soft">
          {giftee.name}’s wishlist
        </p>
        <p className="mt-1 text-[15px] whitespace-pre-line text-ink">
          {giftee.wishlist ||
            'Nothing yet. Check back later, or surprise them!'}
        </p>
      </div>
    </section>
  )
}
