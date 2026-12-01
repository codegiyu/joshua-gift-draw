import { motion } from 'motion/react'
import { useEffect } from 'react'
import { Avatar } from '#/components/ui/Avatar'
import { celebrate } from '#/lib/confetti'
import { playSound, vibrate } from '#/lib/sound'
import { useCalm } from '#/lib/use-calm'
import type { Giftee } from './types'

/**
 * The unfolded slip. When `fresh` (just drawn), it unfurls from a fold with
 * confetti and a chime; on later visits it simply sits there.
 */
export function GifteeCard({
  giftee,
  fresh,
}: {
  giftee: Giftee
  fresh: boolean
}) {
  const reduceMotion = useCalm()

  useEffect(() => {
    if (!fresh) return
    playSound('reveal')
    vibrate([40, 60, 40, 60, 120])
    // No confetti when motion is calmed.
    if (reduceMotion) return
    const id = window.setTimeout(() => void celebrate(), 520)
    return () => window.clearTimeout(id)
  }, [fresh, reduceMotion])

  const unfurl = fresh
    ? {
        initial: { scaleY: 0.28, rotateX: 70, opacity: 0.6 },
        animate: { scaleY: 1, rotateX: 0, opacity: 1 },
        transition: { type: 'spring' as const, stiffness: 140, damping: 16 },
      }
    : {}
  const pop = (delay: number) =>
    fresh
      ? {
          initial: { opacity: 0, scale: 0.6, y: 10 },
          animate: { opacity: 1, scale: 1, y: 0 },
          transition: {
            type: 'spring' as const,
            stiffness: 320,
            damping: 18,
            delay,
          },
        }
      : {}

  return (
    <section
      aria-labelledby="giftee-title"
      className="mx-auto max-w-sm [perspective:900px]"
    >
      <motion.div
        {...unfurl}
        style={{ transformOrigin: 'top center' }}
        className="relative rounded-[22px] bg-paper px-6 pt-8 pb-6 text-center text-night shadow-slip"
      >
        <span
          aria-hidden
          className="absolute inset-0 rounded-[22px] bg-[repeating-linear-gradient(0deg,transparent_0_23px,rgb(52_40_122/0.05)_23px_24px)]"
        />
        <div className="relative">
          <motion.p
            {...pop(0.3)}
            className="text-[15px] font-semibold text-night-3"
          >
            {fresh ? 'You picked…' : 'You’re buying for'}
          </motion.p>
          <motion.div {...pop(0.45)} className="mt-4 flex justify-center">
            <span className="rounded-full p-1.5 ring-4 ring-marigold">
              <Avatar
                gender={giftee.gender}
                imageUrl={giftee.imageUrl}
                size={136}
              />
            </span>
          </motion.div>
          <motion.h2
            {...pop(0.6)}
            id="giftee-title"
            className="mt-4 font-play text-[52px] leading-none font-extrabold tracking-[-0.03em]"
          >
            {giftee.name}
          </motion.h2>
          <motion.p {...pop(0.75)} className="mt-3 text-[15px] text-night/70">
            Shh. This stays between you and the hat.
          </motion.p>

          <motion.div
            {...pop(0.9)}
            className="mt-6 rounded-2xl bg-paper-shade/70 p-4 text-left"
          >
            <p className="text-[13px] font-semibold text-night-3">
              {giftee.name}’s wishlist
            </p>
            <p className="mt-1 text-[15px] whitespace-pre-line">
              {giftee.wishlist ||
                'Nothing yet. Check back later, or surprise them!'}
            </p>
          </motion.div>
        </div>
      </motion.div>
    </section>
  )
}
