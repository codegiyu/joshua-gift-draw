import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { celebrate } from '#/lib/confetti'
import { playSound, vibrate } from '#/lib/sound'
import { useCalm } from '#/lib/use-calm'
import type { PublicParticipant } from './types'

type Stage = 'waiting' | 'drumroll' | 'shown'

/** After the reveal (gift day, or early by the organiser): a gift to tap open. */
export function GifterReveal({ gifter }: { gifter: PublicParticipant | null }) {
  const reduceMotion = useCalm()
  const [stage, setStage] = useState<Stage>('waiting')

  async function open() {
    setStage('drumroll')
    playSound('drumroll')
    await new Promise((resolve) =>
      setTimeout(resolve, reduceMotion ? 100 : 1100),
    )
    setStage('shown')
    playSound('reveal')
    vibrate([40, 60, 40, 60, 120])
    if (!reduceMotion) void celebrate()
  }

  return (
    <section
      aria-labelledby="gifter-title"
      className="mx-auto max-w-sm text-center"
    >
      <h2
        id="gifter-title"
        className="font-play text-[36px] leading-none font-extrabold tracking-tight"
      >
        Who drew you?
      </h2>

      {!gifter ? (
        <p className="mt-4 text-moon-soft">
          Nobody drew you this time. Ask the organiser.
        </p>
      ) : (
        <div
          className="mt-6 grid min-h-64 place-items-center"
          aria-live="polite"
        >
          <AnimatePresence mode="wait">
            {stage === 'shown' ? (
              <motion.div
                key="gifter"
                initial={{ opacity: 0, scale: 0.5, rotate: -8 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 14 }}
              >
                <span className="inline-block rounded-full p-1.5 ring-4 ring-hibiscus">
                  <Avatar
                    gender={gifter.gender}
                    imageUrl={gifter.imageUrl}
                    size={136}
                  />
                </span>
                <p className="mt-4 font-play text-[52px] leading-none font-extrabold tracking-[-0.03em]">
                  {gifter.name}
                </p>
                <p className="mt-2 text-moon-soft">
                  has been shopping for you.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="box"
                exit={{ scale: 1.3, opacity: 0, transition: { duration: 0.2 } }}
                className="flex flex-col items-center"
              >
                <motion.div
                  animate={
                    stage === 'drumroll'
                      ? {
                          rotate: [0, -8, 8, -10, 10, -6, 6, 0],
                          y: [0, -4, 0, -6, 0],
                        }
                      : { y: [0, -6, 0] }
                  }
                  transition={
                    stage === 'drumroll'
                      ? { duration: 1.1 }
                      : { duration: 2, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="relative h-32 w-36"
                  aria-hidden
                >
                  <span className="absolute top-4 left-1/2 h-8 w-36 -translate-x-1/2 rounded-lg bg-[#ff6b8e]" />
                  <span className="absolute bottom-0 left-1/2 h-22 w-30 -translate-x-1/2 rounded-b-lg bg-hibiscus" />
                  <span className="absolute top-4 bottom-0 left-1/2 w-5 -translate-x-1/2 bg-marigold" />
                  <span className="absolute top-0 left-[calc(50%-26px)] size-7 rotate-[-30deg] rounded-full border-[5px] border-marigold" />
                  <span className="absolute top-0 left-[calc(50%-2px)] size-7 rotate-[30deg] rounded-full border-[5px] border-marigold" />
                </motion.div>
                <Button
                  variant="primary"
                  className="mt-7 h-13 rounded-2xl px-8 text-[17px]"
                  data-sfx="none"
                  disabled={stage === 'drumroll'}
                  onClick={open}
                >
                  {stage === 'drumroll' ? 'Opening…' : 'Open your gift'}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </section>
  )
}
