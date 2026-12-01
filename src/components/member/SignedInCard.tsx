import { Link, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { signOutMember } from '#/server/functions/member.functions'
import type { PublicParticipant } from './types'

/** The homepage for someone signed in: back to their page, or sign out. */
export function SignedInCard({ me }: { me: PublicParticipant }) {
  const router = useRouter()
  const signOut = useServerFn(signOutMember)
  const [leaving, setLeaving] = useState(false)

  return (
    <section
      aria-labelledby="signed-in-title"
      className="mx-auto max-w-sm rounded-[28px] bg-night-2 p-7 text-center shadow-panel"
    >
      <div className="flex justify-center">
        <span className="rounded-full p-1 ring-2 ring-marigold">
          <Avatar gender={me.gender} imageUrl={me.imageUrl} size={96} />
        </span>
      </div>
      <h2
        id="signed-in-title"
        className="mt-4 font-play text-[28px] leading-tight font-extrabold tracking-tight"
      >
        You’re in, {me.name}
      </h2>
      <Link
        to="/me"
        data-sfx="select"
        className="mt-6 flex h-13 w-full items-center justify-center rounded-2xl bg-marigold text-[17px] font-semibold text-night shadow-[0_2px_0_var(--color-marigold-deep)] transition-transform duration-150 active:scale-[0.97]"
      >
        Go to my page
      </Link>
      <Button
        variant="ghost"
        className="mt-2 w-full"
        busy={leaving}
        onClick={async () => {
          setLeaving(true)
          try {
            await signOut()
          } finally {
            await router.navigate({ to: '/' })
            await router.invalidate()
          }
        }}
      >
        Not {me.name}? Sign out
      </Button>
    </section>
  )
}
