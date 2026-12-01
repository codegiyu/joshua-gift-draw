import { useServerFn } from '@tanstack/react-start'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useRef, useState } from 'react'
import { Button } from '#/components/ui/Button'
import { playSound, vibrate } from '#/lib/sound'
import { useCalm } from '#/lib/use-calm'
import { drawMyGiftee } from '#/server/functions/member.functions'
import { Slip } from './Slip'
import type { Giftee, PublicParticipant } from './types'

type Phase = 'spread' | 'folding' | 'shuffling' | 'choose' | 'picked'

const TILTS = [-6, 4, -3, 5, -5, 3, -4, 6, -2]
const SHUFFLES = 7
const SHUFFLE_MS = 300
/** Long enough for the chosen slip to rise and wobble before it opens. */
const MIN_SUSPENSE_MS = 1700

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function shuffled(order: Array<number>): Array<number> {
  const next = [...order]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

/**
 * The draw as a little game: everyone else's name on a slip, folded,
 * shuffled, then you pick one. The names and the slip you tap are theatre:
 * the server chooses your giftee when you tap, and the result is whatever it
 * says, so nothing here can be inspected or gamed.
 */
export function SlipGame({
  players,
  onDrawn,
  onNeedPin,
}: {
  players: Array<PublicParticipant>
  onDrawn: (giftee: Giftee, closesInMs: number) => void
  onNeedPin: () => void
}) {
  const draw = useServerFn(drawMyGiftee)
  const reduceMotion = useCalm()
  const [phase, setPhase] = useState<Phase>('spread')
  const [order, setOrder] = useState(() => players.map((_, i) => i))
  const [picked, setPicked] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const folded = phase !== 'spread'
  const sectionRef = useRef<HTMLElement>(null)
  // Keep the grid's height while slips fall away, so the page doesn't jump.
  const rows = Math.ceil(players.length / 3)
  const gridMinHeight = rows * 96 + (rows - 1) * 20

  async function foldAndShuffle() {
    setError(null)
    sectionRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
    playSound('fold')
    setPhase('folding')
    await wait(reduceMotion ? 150 : 650)
    if (!reduceMotion) {
      setPhase('shuffling')
      playSound('shuffle')
      let current = order
      for (let i = 0; i < SHUFFLES; i++) {
        current = shuffled(current)
        setOrder(current)
        await wait(SHUFFLE_MS)
      }
      await wait(250)
    }
    setPhase('choose')
  }

  async function pick(slip: number) {
    if (phase !== 'choose') return
    playSound('pick')
    vibrate(35)
    setPicked(slip)
    setPhase('picked')
    try {
      const [result] = await Promise.all([
        draw(),
        wait(reduceMotion ? 300 : MIN_SUSPENSE_MS),
      ])
      if (result.ok) onDrawn(result.giftee, result.closesInMs)
      else if (result.needsPin) onNeedPin()
      else {
        setError(result.error)
        setPicked(null)
        setPhase('choose')
      }
    } catch {
      setError(
        'Couldn’t reach the server. Check your connection and try again.',
      )
      setPicked(null)
      setPhase('choose')
    }
  }

  const heading = {
    spread: 'Here’s everyone in the hat',
    folding: 'Folding them up…',
    shuffling: 'Shuffling…',
    choose: 'Pick a slip',
    picked: 'Opening your slip…',
  }[phase]

  return (
    <section
      ref={sectionRef}
      aria-labelledby="game-title"
      className="scroll-mt-6 text-center"
    >
      <h2
        id="game-title"
        aria-live="polite"
        className="font-play text-[34px] leading-none font-extrabold tracking-tight"
      >
        {heading}
      </h2>
      <p className="mt-3 min-h-6 text-moon-soft">
        {phase === 'spread' ? 'One of these is who you’ll buy for.' : null}
        {phase === 'choose' ? 'Trust your gut. Tap one.' : null}
      </p>

      <LayoutGroup>
        <ul
          style={{ minHeight: gridMinHeight }}
          className="mx-auto mt-8 grid max-w-sm grid-cols-3 place-items-center content-start gap-x-3 gap-y-5"
        >
          <AnimatePresence>
            {order.map((slip, position) => {
              // Once picked, every slip leaves the grid: the chosen one flies to the
              // centre stage, the rest fall away.
              if (phase === 'picked') return null
              return (
                <motion.li
                  key={slip}
                  layout
                  initial={{ opacity: 0, y: -30, rotate: 0 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    rotate:
                      phase === 'shuffling'
                        ? TILTS[(position + slip) % TILTS.length] * 2
                        : TILTS[slip % TILTS.length],
                  }}
                  exit={{
                    opacity: 0,
                    y: 240,
                    rotate: TILTS[slip % TILTS.length] * 4,
                    // Fall away with gravity (ease-in) when another slip is picked.
                    transition: { duration: 0.5, ease: [0.55, 0, 1, 0.45] },
                  }}
                  transition={{
                    layout: { type: 'spring', stiffness: 420, damping: 30 },
                    default: {
                      type: 'spring',
                      stiffness: 260,
                      damping: 20,
                      delay: phase === 'spread' ? slip * 0.06 : 0,
                    },
                  }}
                >
                  <motion.button
                    type="button"
                    data-sfx="none"
                    disabled={phase !== 'choose'}
                    onClick={() => pick(slip)}
                    aria-label={
                      phase === 'choose'
                        ? `Slip ${position + 1}`
                        : players[slip].name
                    }
                    whileHover={
                      phase === 'choose' ? { y: -6, rotate: 0 } : undefined
                    }
                    whileTap={phase === 'choose' ? { scale: 0.92 } : undefined}
                    className="block rounded-md disabled:cursor-default"
                  >
                    <Slip name={players[slip].name} folded={folded} />
                  </motion.button>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>

        <AnimatePresence>
          {phase === 'picked' && picked !== null ? (
            <motion.div
              key="picked"
              className="fixed inset-0 z-10 grid place-items-center"
              initial={{ backgroundColor: 'rgb(27 20 64 / 0)' }}
              animate={{ backgroundColor: 'rgb(27 20 64 / 0.6)' }}
            >
              <motion.div
                initial={{ scale: 0.7, y: 120, opacity: 0, rotate: -12 }}
                animate={{
                  scale: 1.9,
                  y: 0,
                  opacity: 1,
                  rotate: [-12, 0, -5, 5, -4, 4, 0],
                }}
                transition={{
                  scale: { type: 'spring', stiffness: 180, damping: 14 },
                  y: { type: 'spring', stiffness: 180, damping: 18 },
                  opacity: { duration: 0.2 },
                  rotate: { duration: 1.2, delay: 0.25, ease: 'easeInOut' },
                }}
              >
                <Slip folded />
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </LayoutGroup>

      {error ? (
        <p role="alert" className="mt-6 font-medium text-hibiscus">
          {error}
        </p>
      ) : null}

      <div className="mt-10 h-13">
        <AnimatePresence>
          {phase === 'spread' ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { delay: 0.5 } }}
              exit={{ opacity: 0, y: 10 }}
            >
              <Button
                variant="primary"
                data-sfx="none"
                className="h-13 rounded-2xl px-8 text-[17px]"
                onClick={foldAndShuffle}
              >
                Fold and shuffle
              </Button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </section>
  )
}
