import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useCallback, useState } from 'react'
import { Countdown } from '#/components/member/Countdown'
import { GifteeCard } from '#/components/member/GifteeCard'
import { GifterReveal } from '#/components/member/GifterReveal'
import { MemberShell } from '#/components/member/MemberShell'
import { SlipGame } from '#/components/member/SlipGame'
import { WishlistEditor } from '#/components/member/WishlistEditor'
import type { Giftee, MyView } from '#/components/member/types'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { pageTitle } from '#/lib/site'
import { getMyView, signOutMember } from '#/server/functions/member.functions'

export const Route = createFileRoute('/me')({
  loader: async () => {
    const view = await getMyView()
    // Not signed in, or signed out by a PIN reset: back to "who are you?".
    if (!view) throw redirect({ to: '/' })
    return view
  },
  // Titles describe the stage, never a name: they linger in a shared phone's history.
  head: ({ loaderData }) => ({
    meta: [
      {
        title: pageTitle(
          loaderData?.status === 'revealed'
            ? 'Gift Day Reveal'
            : loaderData?.giftee
              ? 'Your giftee'
              : 'Draw your name',
        ),
      },
    ],
  }),
  component: MemberHome,
})

function MemberHome() {
  const view = Route.useLoaderData()
  const router = useRouter()
  const signOut = useServerFn(signOutMember)
  const [justDrawn, setJustDrawn] = useState<Giftee | null>(null)
  const [leaving, setLeaving] = useState(false)
  const refresh = useCallback(() => router.invalidate(), [router])

  const giftee = justDrawn ?? view.giftee
  const revealed = view.status === 'revealed'

  return (
    <MemberShell giftDayAt={view.giftDayAt}>
      <main>
        <header className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar
              gender={view.me.gender}
              imageUrl={view.me.imageUrl}
              size={44}
            />
            <p className="font-play text-[22px] leading-tight font-extrabold">
              Hi, {view.me.name}
            </p>
          </div>
          <Button
            variant="secondary"
            busy={leaving}
            onClick={async () => {
              setLeaving(true)
              try {
                await signOut()
              } finally {
                await router.navigate({ to: '/' })
              }
            }}
          >
            Not you?
          </Button>
        </header>

        <div className="mx-auto mt-12 max-w-xl space-y-14">
          {revealed ? <GifterReveal gifter={view.gifter} /> : null}

          <MainCard
            view={view}
            giftee={giftee}
            fresh={justDrawn !== null}
            onDrawn={(g) => {
              setJustDrawn(g)
              void refresh()
            }}
          />

          {view.giftDayAt && !revealed ? (
            <section aria-label="Countdown to gift day" className="text-center">
              <Countdown
                giftDayAt={view.giftDayAt}
                serverNow={view.serverNow}
                onDone={refresh}
              />
              <p className="mt-3 text-sm text-moon-faint">until gift day</p>
            </section>
          ) : null}

          <WishlistEditor initial={view.me.wishlist} />
        </div>
      </main>
    </MemberShell>
  )
}

function MainCard({
  view,
  giftee,
  fresh,
  onDrawn,
}: {
  view: MyView
  giftee: Giftee | null
  fresh: boolean
  onDrawn: (giftee: Giftee) => void
}) {
  if (giftee) return <GifteeCard giftee={giftee} fresh={fresh} />

  if (view.status === 'open') {
    return <SlipGame players={view.players} onDrawn={onDrawn} />
  }

  const message = {
    setup: {
      title: 'The hat isn’t ready yet',
      body: 'The organiser hasn’t opened the draw. Come back once they do.',
    },
    closed: {
      title: 'The draw is paused',
      body: 'The organiser has paused drawing for now. Check back soon.',
    },
    revealed: {
      title: 'You didn’t pick a slip',
      body: 'The draw closed before you picked. Have a word with the organiser.',
    },
  }[view.status]

  return (
    <section className="mx-auto max-w-sm rounded-[28px] bg-night-2 p-8 text-center shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]">
      <h2 className="font-play text-[30px] leading-tight font-extrabold tracking-tight">
        {message.title}
      </h2>
      <p className="mt-3 text-moon-soft">{message.body}</p>
    </section>
  )
}
