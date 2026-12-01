import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Countdown } from '#/components/member/Countdown'
import { MemberShell } from '#/components/member/MemberShell'
import { PinEntry } from '#/components/member/PinEntry'
import { RulesIntro, hasSeenRules } from '#/components/member/RulesIntro'
import { SignedInCard } from '#/components/member/SignedInCard'
import { WhoAreYou } from '#/components/member/WhoAreYou'
import type { PublicParticipant } from '#/components/member/types'
import { getLandingData } from '#/server/functions/member.functions'

/** `?home` means the member chose to visit the homepage. */
const searchSchema = z.object({
  home: z.boolean().optional().catch(undefined),
})

export const Route = createFileRoute('/')({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ home: search.home }),
  loader: async ({ deps }) => {
    const data = await getLandingData()
    // Opening the app takes returning members straight to their own page.
    if (data.me && !deps.home) throw redirect({ to: '/me' })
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
  const { participants, draw, me, serverNow } = Route.useLoaderData()
  const navigate = useNavigate()
  // Decided after mount (localStorage), so SSR never flashes the wrong step.
  const [step, setStep] = useState<Step>({ kind: 'loading' })
  useEffect(() => {
    setStep(hasSeenRules() ? { kind: 'pick' } : { kind: 'rules' })
  }, [])
  // Each step starts at the top (e.g. the PIN screen after scrolling the picker).
  useEffect(() => {
    if (step.kind !== 'loading') window.scrollTo({ top: 0 })
  }, [step.kind])

  return (
    <MemberShell giftDayAt={draw.giftDayAt}>
      <main>
        <header className="mb-10 text-center">
          <h1 className="mx-auto max-w-md font-play text-[52px] leading-[0.92] font-extrabold tracking-[-0.03em] sm:text-[68px]">
            Joshua Family Gift Draw
          </h1>
          {draw.giftDayAt && draw.status !== 'revealed' ? (
            <div className="mt-8">
              <Countdown giftDayAt={draw.giftDayAt} serverNow={serverNow} />
              <p className="mt-3 text-sm text-moon-faint">until gift day</p>
            </div>
          ) : null}
        </header>

        {me ? (
          <SignedInCard me={me} />
        ) : (
          <>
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
                  className="text-sm font-medium text-moon-faint underline-offset-4 hover:text-moon hover:underline"
                >
                  How does this work?
                </button>
              </p>
            )}
          </>
        )}
      </main>
    </MemberShell>
  )
}
