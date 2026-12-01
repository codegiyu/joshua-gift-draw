import {
  Link,
  createFileRoute,
  redirect,
  useRouter,
} from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useCallback, useState } from 'react'
import { Countdown } from '#/components/member/Countdown'
import { MatchVault } from '#/components/member/MatchVault'
import type { OpenMatch } from '#/components/member/MatchVault'
import { GifterReveal } from '#/components/member/GifterReveal'
import { MemberShell } from '#/components/member/MemberShell'
import { PinPrompt } from '#/components/member/PinPrompt'
import { SlipGame } from '#/components/member/SlipGame'
import { WishlistEditor } from '#/components/member/WishlistEditor'
import type { MyView } from '#/components/member/types'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { Icon } from '#/components/ui/Icon'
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
            : loaderData?.hasDrawn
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
  const [justDrawn, setJustDrawn] = useState<OpenMatch | null>(null)
  const [leaving, setLeaving] = useState(false)
  const refresh = useCallback(() => router.invalidate(), [router])
  const forgetMatch = useCallback(() => setJustDrawn(null), [])

  const revealed = view.status === 'revealed'

  return (
    <MemberShell giftDayAt={view.giftDayAt}>
      <main>
        <header className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {/* ?home keeps the homepage from bouncing signed-in members back. */}
            <Link
              to="/"
              search={{ home: true }}
              aria-label="Home"
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/8 text-moon shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] transition-colors hover:bg-white/14"
            >
              <Icon name="home" />
            </Link>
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
            className="shrink-0"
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
            justDrawn={justDrawn}
            onFold={forgetMatch}
            onDrawn={(match) => {
              setJustDrawn(match)
              void refresh()
            }}
            onUnlocked={() => void refresh()}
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
  justDrawn,
  onFold,
  onDrawn,
  onUnlocked,
}: {
  view: MyView
  justDrawn: OpenMatch | null
  onFold: () => void
  onDrawn: (match: OpenMatch) => void
  onUnlocked: () => void
}) {
  // Set if the PIN window runs out between loading the page and drawing.
  const [expired, setExpired] = useState(false)

  if (justDrawn || view.hasDrawn) {
    return <MatchVault justDrawn={justDrawn} onFold={onFold} />
  }

  if (view.status === 'open') {
    if (expired || view.pinMsLeft <= 0) {
      return (
        <PinPrompt
          title="Enter your PIN to draw"
          body="It’s been a while. Show us it’s still you."
          action="Continue"
          onUnlocked={() => {
            setExpired(false)
            onUnlocked()
          }}
        />
      )
    }
    return (
      <SlipGame
        players={view.players}
        onNeedPin={() => setExpired(true)}
        onDrawn={(giftee, closesInMs) => onDrawn({ giftee, closesInMs })}
      />
    )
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
