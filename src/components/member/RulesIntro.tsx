import { useState } from 'react'
import { Button } from '#/components/ui/Button'
import { formatLagos } from '#/lib/lagos-time'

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

function steps(giftDayAt: string | null) {
  return [
    {
      title: 'Everyone goes in the hat',
      body: 'Each member of the Joshua family has a name on a little slip of paper.',
    },
    {
      title: 'Tell us who you are',
      body: 'Tap your photo and enter the secret PIN the organiser gave you.',
    },
    {
      title: 'Draw one slip',
      body: 'The name you unfold is who you’re buying for. Keep it to yourself!',
    },
    {
      title: 'The big reveal',
      body: giftDayAt
        ? `On gift day (${formatLagos(giftDayAt)}) everyone finds out who drew them.`
        : 'On gift day everyone finds out who drew them.',
    },
  ]
}

/** Skippable, step-by-step rules. Phase 6 adds the animation. */
export function RulesIntro({
  giftDayAt,
  onDone,
}: {
  giftDayAt: string | null
  onDone: () => void
}) {
  const all = steps(giftDayAt)
  const [index, setIndex] = useState(0)
  const step = all[index]
  const last = index === all.length - 1
  const finish = () => {
    markRulesSeen()
    onDone()
  }

  return (
    <section aria-labelledby="rules-title" className="mx-auto w-full max-w-md">
      <div className="flex justify-end">
        <Button variant="ghost" onClick={finish}>
          Skip
        </Button>
      </div>
      <div className="mt-4 rounded-2xl bg-card p-7 text-center shadow-lift">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-faint uppercase">
          How it works · {index + 1} of {all.length}
        </p>
        <h2
          id="rules-title"
          className="mt-3 font-display text-[28px] leading-tight font-semibold tracking-tight"
        >
          {step.title}
        </h2>
        <p className="mt-3 text-[17px] leading-relaxed text-ink-soft">
          {step.body}
        </p>
        <div className="mt-6 flex justify-center gap-1.5" aria-hidden>
          {all.map((s, i) => (
            <span
              key={s.title}
              className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-ribbon' : 'w-1.5 bg-kraft'}`}
            />
          ))}
        </div>
        <div className="mt-6 flex justify-center gap-2">
          {index > 0 ? (
            <Button variant="ghost" onClick={() => setIndex(index - 1)}>
              Back
            </Button>
          ) : null}
          <Button
            variant="primary"
            onClick={last ? finish : () => setIndex(index + 1)}
          >
            {last ? 'Let’s go' : 'Next'}
          </Button>
        </div>
      </div>
    </section>
  )
}
