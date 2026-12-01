import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { signInMember } from '#/server/functions/member.functions'
import type { PublicParticipant } from './types'

export function PinEntry({
  participant,
  onBack,
  onSignedIn,
}: {
  participant: PublicParticipant
  onBack: () => void
  onSignedIn: () => void
}) {
  const signIn = useServerFn(signInMember)
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  return (
    <section aria-labelledby="pin-title" className="mx-auto w-full max-w-sm">
      <Button variant="ghost" onClick={onBack}>
        ‹ Not me
      </Button>
      <div className="mt-4 rounded-2xl bg-card p-7 text-center shadow-lift">
        <div className="flex justify-center">
          <Avatar
            name={participant.name}
            imageUrl={participant.imageUrl}
            size={96}
          />
        </div>
        <h2
          id="pin-title"
          className="mt-4 font-display text-[28px] font-semibold tracking-tight"
        >
          Hi, {participant.name}
        </h2>
        <p className="mt-1 text-ink-soft">Enter your secret PIN.</p>

        <form
          className="mt-6"
          onSubmit={async (event) => {
            event.preventDefault()
            setBusy(true)
            setError(null)
            try {
              const result = await signIn({
                data: { slug: participant.slug, pin },
              })
              if (result.ok) onSignedIn()
              else {
                setError(result.error)
                setPin('')
              }
            } catch {
              setError(
                'Couldn’t reach the server. Check your connection and try again.',
              )
            } finally {
              setBusy(false)
            }
          }}
        >
          <label htmlFor="pin" className="sr-only">
            PIN
          </label>
          <input
            id="pin"
            value={pin}
            onChange={(event) =>
              setPin(event.target.value.replace(/\D/g, '').slice(0, 8))
            }
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'pin-error' : undefined}
            placeholder="••••"
            className="h-16 w-full rounded-xl bg-well text-center font-display text-[32px] tracking-[0.5em] text-ink tabular-nums shadow-[inset_0_0_0_1px_var(--color-line)] placeholder:text-ink-ghost focus:shadow-[inset_0_0_0_2px_var(--color-ribbon)] focus:outline-none"
          />
          {error ? (
            <p
              id="pin-error"
              role="alert"
              className="mt-3 text-[15px] text-wine"
            >
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            variant="primary"
            busy={busy}
            disabled={pin.length < 4}
            className="mt-5 h-12 w-full text-base"
          >
            Let me in
          </Button>
        </form>
      </div>
    </section>
  )
}
