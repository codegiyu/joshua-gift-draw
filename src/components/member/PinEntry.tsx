import { useServerFn } from '@tanstack/react-start'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { playSound, vibrate } from '#/lib/sound'
import { signInMember } from '#/server/functions/member.functions'
import { PinInput } from './PinInput'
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
          <PinInput
            value={pin}
            error={error}
            onChange={(next) => {
              setError(null)
              setPin(next)
            }}
          />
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
