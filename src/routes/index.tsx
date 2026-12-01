import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Countdown } from '#/components/member/Countdown'
import { PinEntry } from '#/components/member/PinEntry'
import { RulesIntro, hasSeenRules } from '#/components/member/RulesIntro'
import { WhoAreYou } from '#/components/member/WhoAreYou'
import type { PublicParticipant } from '#/components/member/types'
import { getLandingData } from '#/server/functions/member.functions'

export const Route = createFileRoute('/')({
  loader: async () => {
    const data = await getLandingData()
    // Returning members skip straight to their own page.
    if (data.me) throw redirect({ to: '/me' })
    return data
  },
  component: Landing,
})

type Step =
  | { kind: 'loading' }
  | { kind: 'rules' }
  | { kind: 'pick' }
  | { kind: 'pin'; participant: PublicParticipant }

function Landing() {
  const { participants, draw, serverNow } = Route.useLoaderData()
  const navigate = useNavigate()
  // Decided after mount (localStorage), so SSR never flashes the wrong step.
  const [step, setStep] = useState<Step>({ kind: 'loading' })
  useEffect(() => {
    setStep(hasSeenRules() ? { kind: 'pick' } : { kind: 'rules' })
  }, [])

  return (
    <main className="min-h-screen px-4 pt-10 pb-16">
      <header className="mb-8 text-center">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-faint uppercase">
          The Joshua Family
        </p>
        <h1 className="mt-1 font-display text-[40px] leading-none font-semibold tracking-tight">
          Gift Draw <span aria-hidden>🎁</span>
        </h1>
        {draw.giftDayAt && draw.status !== 'revealed' ? (
          <div className="mt-6">
            <Countdown giftDayAt={draw.giftDayAt} serverNow={serverNow} />
          </div>
        ) : null}
      </header>

      {step.kind === 'rules' ? (
        <RulesIntro
          giftDayAt={draw.giftDayAt}
          onDone={() => setStep({ kind: 'pick' })}
        />
      ) : null}
      {step.kind === 'pick' ? (
        <WhoAreYou
          participants={participants}
          onPick={(participant) => setStep({ kind: 'pin', participant })}
        />
      ) : null}
      {step.kind === 'pin' ? (
        <PinEntry
          participant={step.participant}
          onBack={() => setStep({ kind: 'pick' })}
          onSignedIn={() => navigate({ to: '/me' })}
        />
      ) : null}
      {step.kind === 'rules' || step.kind === 'loading' ? null : (
        <p className="mt-10 text-center">
          <button
            type="button"
            onClick={() => setStep({ kind: 'rules' })}
            className="text-sm font-medium text-ink-faint underline-offset-4 hover:text-ink hover:underline"
          >
            How does this work?
          </button>
        </p>
      )}
    </main>
  )
}
