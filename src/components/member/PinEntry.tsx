import { useServerFn } from '@tanstack/react-start'
import { motion, useAnimate } from 'motion/react'
import { useState } from 'react'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { playSound, vibrate } from '#/lib/sound'
import { signInMember } from '#/server/functions/member.functions'
import type { PublicParticipant } from './types'

const MAX = 8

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
  const [dotsRef, animate] = useAnimate()
  const dots = Math.max(4, pin.length)

  return (
    <section aria-labelledby="pin-title" className="mx-auto w-full max-w-sm">
      <Button variant="secondary" onClick={onBack}>
        ‹ Not me
      </Button>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        className="mt-5 text-center"
      >
        <div className="flex justify-center">
          <span className="rounded-full p-1 ring-2 ring-marigold">
            <Avatar
              gender={participant.gender}
              imageUrl={participant.imageUrl}
              size={112}
            />
          </span>
        </div>
        <h2
          id="pin-title"
          className="mt-5 font-play text-[36px] leading-none font-extrabold tracking-tight"
        >
          Hi, {participant.name}
        </h2>
        <p className="mt-2 text-moon-soft">Enter your secret PIN.</p>

        <form
          className="mt-7"
          onSubmit={async (event) => {
            event.preventDefault()
            setBusy(true)
            setError(null)
            try {
              const result = await signIn({
                data: { slug: participant.slug, pin },
              })
              if (result.ok) {
                playSound('success')
                vibrate(30)
                onSignedIn()
              } else {
                playSound('error')
                vibrate([60, 50, 60])
                setError(result.error)
                setPin('')
                void animate(
                  dotsRef.current,
                  { x: [0, -10, 10, -6, 6, 0] },
                  { duration: 0.36 },
                )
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
          {/* The real input covers the dots, so taps open the number pad. */}
          <label className="relative mx-auto block w-fit cursor-text rounded-xl focus-within:ring-2 focus-within:ring-marigold/60">
            <span className="sr-only">PIN</span>
            <div
              ref={dotsRef}
              className="flex justify-center gap-3 px-2 py-3"
              aria-hidden
            >
              {Array.from({ length: dots }, (_, i) => (
                <motion.span
                  key={i}
                  animate={{ scale: i < pin.length ? 1 : 0.7 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                  className={`size-5 rounded-full ${i < pin.length ? 'bg-marigold' : 'border-2 border-moon-faint'}`}
                />
              ))}
            </div>
            <input
              value={pin}
              onChange={(event) => {
                setError(null)
                const next = event.target.value.replace(/\D/g, '').slice(0, MAX)
                // Each digit sounds a little higher than the last.
                if (next.length > pin.length) playSound('key', next.length * 2)
                else if (next.length < pin.length) playSound('erase')
                setPin(next)
              }}
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'pin-error' : undefined}
              className="absolute inset-0 h-full w-full cursor-text rounded-xl text-transparent caret-transparent opacity-0"
            />
          </label>
          {error ? (
            <p
              id="pin-error"
              role="alert"
              className="mt-3 text-[15px] font-medium text-hibiscus"
            >
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            data-sfx="none"
            variant="primary"
            busy={busy}
            disabled={pin.length < 4}
            className="mt-6 h-13 w-full rounded-2xl text-[17px]"
          >
            Let me in
          </Button>
        </form>
      </motion.div>
    </section>
  )
}
