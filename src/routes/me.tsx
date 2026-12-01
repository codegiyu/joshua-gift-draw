import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useCallback, useState } from 'react'
import { Countdown } from '#/components/member/Countdown'
import { DrawTable } from '#/components/member/DrawTable'
import { GifteeCard } from '#/components/member/GifteeCard'
import { GifterReveal } from '#/components/member/GifterReveal'
import { WishlistEditor } from '#/components/member/WishlistEditor'
import type { Giftee, MyView } from '#/components/member/types'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { getMyView, signOutMember } from '#/server/functions/member.functions'

export const Route = createFileRoute('/me')({
  loader: async () => {
    const view = await getMyView()
    // Not signed in, or signed out by a PIN reset: back to "who are you?".
    if (!view) throw redirect({ to: '/' })
    return view
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.me.name} · Joshua Gift Draw`
          : 'Joshua Gift Draw',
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
    <main className="min-h-screen px-4 pt-6 pb-16">
      <header className="mx-auto flex max-w-xl items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar name={view.me.name} imageUrl={view.me.imageUrl} size={40} />
          <div>
            <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-faint uppercase">
              Joshua Gift Draw
            </p>
            <p className="font-display text-lg leading-tight font-semibold">
              Hi, {view.me.name}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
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

      <div className="mx-auto mt-10 max-w-xl space-y-10">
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
            <p className="mb-3 text-[11px] font-semibold tracking-[0.14em] text-ink-faint uppercase">
              Until gift day
            </p>
            <Countdown
              giftDayAt={view.giftDayAt}
              serverNow={view.serverNow}
              onDone={refresh}
            />
          </section>
        ) : null}

        <WishlistEditor initial={view.me.wishlist} />
      </div>
    </main>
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
    return <DrawTable total={view.progress.total} onDrawn={onDrawn} />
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
      title: 'You didn’t draw a slip',
      body: 'The draw closed before you picked. Have a word with the organiser.',
    },
  }[view.status]

  return (
    <section className="mx-auto max-w-sm rounded-2xl bg-card p-8 text-center shadow-paper">
      <h2 className="font-display text-2xl font-semibold tracking-tight">
        {message.title}
      </h2>
      <p className="mt-2 text-ink-soft">{message.body}</p>
    </section>
  )
}
