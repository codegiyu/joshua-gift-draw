import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '#/components/ui/Button'
import { formatLagos } from '#/lib/lagos-time'
import { useCalm } from '#/lib/use-calm'

const RULES_KEY = 'gd_rules_seen'

export const hasSeenRules = (): boolean => {
  try {
    return localStorage.getItem(RULES_KEY) === '1'
  } catch {
    return false // private mode / storage blocked: just show the rules again
  }
}

const markRulesSeen = () => {
  try {
    localStorage.setItem(RULES_KEY, '1')
  } catch {
    // Not fatal: they'll see the (skippable) rules next time.
  }
}

const loop = { repeat: Infinity, repeatDelay: 0.6 }

/** Slips dropping into a hat. */
function HatScene() {
  return (
    <div className="relative mx-auto h-36 w-44">
      {[0, 1, 2, 3].map((i) => (
        <motion.span
          key={i}
          className="absolute left-1/2 h-8 w-6 rounded-[3px] bg-paper shadow-slip"
          style={{ x: -12 + (i - 1.5) * 18, rotate: (i - 1.5) * 12 }}
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: [-10, 70], opacity: [0, 1, 1, 0] }}
          transition={{
            duration: 1.1,
            delay: i * 0.28,
            ease: 'easeIn',
            ...loop,
            repeatDelay: 1,
          }}
        />
      ))}
      {/* the hat */}
      <span className="absolute bottom-0 left-1/2 h-16 w-28 -translate-x-1/2 rounded-b-xl bg-hibiscus shadow-[inset_0_-8px_0_rgb(0_0_0/0.15)]" />
      <span className="absolute bottom-14 left-1/2 h-4 w-36 -translate-x-1/2 rounded-full bg-[#e8436b]" />
      <span className="absolute bottom-5 left-1/2 h-3 w-28 -translate-x-1/2 bg-marigold" />
    </div>
  )
}

/** A face and four PIN dots filling in. */
function PinScene() {
  return (
    <div className="mx-auto flex h-36 flex-col items-center justify-center gap-5">
      <span className="grid size-16 place-items-center rounded-full bg-marigold font-play text-3xl font-extrabold text-night">
        J
      </span>
      <div className="flex gap-3">
        {[0, 1, 2, 3].map((i) => (
          <motion.span
            key={i}
            className="size-4 rounded-full border-2 border-moon-soft"
            animate={{
              backgroundColor: [
                'rgb(0 0 0 / 0)',
                '#f1ecff',
                '#f1ecff',
                'rgb(0 0 0 / 0)',
              ],
            }}
            transition={{
              duration: 2.4,
              times: [0, 0.15 + i * 0.12, 0.85, 1],
              ...loop,
            }}
          />
        ))}
      </div>
    </div>
  )
}

/** A folded slip opening to a question mark. */
function UnfoldScene() {
  return (
    <div className="mx-auto grid h-36 place-items-center">
      <motion.div
        className="grid h-28 w-24 place-items-center rounded-md bg-paper shadow-slip"
        animate={{ scaleY: [0.5, 0.5, 1, 1], rotate: [-6, -6, 0, 0] }}
        transition={{
          duration: 2.4,
          times: [0, 0.3, 0.55, 1],
          ease: 'backOut',
          ...loop,
        }}
      >
        <motion.span
          className="font-play text-5xl font-extrabold text-hibiscus"
          animate={{ opacity: [0, 0, 1, 1] }}
          transition={{ duration: 2.4, times: [0, 0.45, 0.6, 1], ...loop }}
        >
          ?
        </motion.span>
      </motion.div>
    </div>
  )
}

/** A gift box popping its lid. */
function GiftScene() {
  return (
    <div className="relative mx-auto h-36 w-32">
      <motion.div
        className="absolute bottom-20 left-1/2 h-6 w-28 -translate-x-1/2 rounded-md bg-leaf"
        animate={{ y: [0, -18, 0], rotate: [0, -10, 0] }}
        transition={{ duration: 1.4, ease: 'easeOut', ...loop }}
      >
        <span className="absolute inset-y-0 left-1/2 w-4 -translate-x-1/2 bg-marigold" />
      </motion.div>
      <div className="absolute bottom-0 left-1/2 h-20 w-24 -translate-x-1/2 rounded-b-md bg-[#25a88f]">
        <span className="absolute inset-y-0 left-1/2 w-4 -translate-x-1/2 bg-marigold" />
      </div>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="absolute bottom-24 left-1/2 size-2 rounded-full bg-marigold"
          animate={{
            x: [0, (i - 1) * 34],
            y: [0, -40 - i * 6],
            opacity: [0, 1, 0],
          }}
          transition={{ duration: 1.4, ease: 'easeOut', ...loop }}
        />
      ))}
    </div>
  )
}

/** Static stand-ins for the looping scenes. */
function StillScene({ index }: { index: number }) {
  const icons = ['🎩', '🔑', '📜', '🎁']
  return (
    <div aria-hidden className="grid h-36 place-items-center text-7xl">
      {icons[index]}
    </div>
  )
}

function steps(
  giftDayAt: string | null,
): Array<{ title: string; body: string; scene: ReactNode }> {
  return [
    {
      title: 'Everyone goes in the hat',
      body: 'Each member of the Joshua family gets a name on a little slip of paper.',
      scene: <HatScene />,
    },
    {
      title: 'Show us it’s you',
      body: 'Tap your photo and enter the secret PIN the organiser gave you.',
      scene: <PinScene />,
    },
    {
      title: 'Pick one slip',
      body: 'Whoever you unfold is who you’re buying for. Keep it to yourself!',
      scene: <UnfoldScene />,
    },
    {
      title: 'Then the big reveal',
      body: giftDayAt
        ? `On ${formatLagos(giftDayAt)}, everyone finds out who drew them.`
        : 'On gift day, everyone finds out who drew them.',
      scene: <GiftScene />,
    },
  ]
}

export function RulesIntro({
  giftDayAt,
  onDone,
}: {
  giftDayAt: string | null
  onDone: () => void
}) {
  const all = steps(giftDayAt)
  const reduceMotion = useCalm()
  const [[index, direction], setPage] = useState<[number, number]>([0, 1])
  const step = all[index]
  const last = index === all.length - 1
  const go = (next: number) => {
    setPage([next, next > index ? 1 : -1])
  }
  const finish = () => {
    markRulesSeen()
    onDone()
  }

  return (
    <section aria-labelledby="rules-title" className="mx-auto w-full max-w-md">
      <div className="relative overflow-hidden rounded-[28px] bg-night-2 px-6 pt-6 pb-7 text-center shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08),0_30px_60px_-30px_rgb(0_0_0/0.6)]">
        <div className="flex justify-end">
          <Button variant="secondary" onClick={finish}>
            Skip
          </Button>
        </div>
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={index}
            custom={direction}
            initial={{ opacity: 0, x: direction * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -40 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          >
            {/* Reduced motion: each scene holds still on a finished frame. */}
            <div className="mt-2">
              {reduceMotion ? (
                <StillScene index={index} />
              ) : (
                <MotionConfig reducedMotion="never">{step.scene}</MotionConfig>
              )}
            </div>
            <h2
              id="rules-title"
              className="mt-6 font-play text-[32px] leading-[1.05] font-extrabold tracking-tight"
            >
              {step.title}
            </h2>
            <p className="mx-auto mt-3 max-w-xs text-[17px] leading-relaxed text-moon-soft">
              {step.body}
            </p>
          </motion.div>
        </AnimatePresence>

        <div
          className="mt-6 flex justify-center gap-2"
          role="group"
          aria-label={`Step ${index + 1} of ${all.length}`}
        >
          {all.map((s, i) => (
            <motion.span
              key={s.title}
              aria-hidden
              animate={{
                width: i === index ? 22 : 8,
                opacity: i === index ? 1 : 0.4,
              }}
              className="h-2 rounded-full bg-marigold"
            />
          ))}
        </div>
        <div className="mt-6 flex justify-center gap-2">
          {index > 0 ? (
            <Button
              variant="secondary"
              data-sfx="back"
              onClick={() => go(index - 1)}
            >
              Back
            </Button>
          ) : null}
          <Button
            variant="primary"
            data-sfx={last ? 'success' : 'step'}
            className="h-12 px-7 text-base"
            onClick={last ? finish : () => go(index + 1)}
          >
            {last ? 'Let’s play' : 'Next'}
          </Button>
        </div>
      </div>
    </section>
  )
}
