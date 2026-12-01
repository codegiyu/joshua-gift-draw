import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { Button } from '#/components/ui/Button'
import { playSound, vibrate } from '#/lib/sound'
import { unlockMyMatch } from '#/server/functions/member.functions'
import { PinInput } from './PinInput'
import type { Giftee } from './types'

export interface Unlocked {
  giftee: Giftee | null
  closesInMs: number
}

/** "Enter your PIN again", for someone who is signed in already. */
export function PinPrompt({
  title,
  body,
  action,
  onUnlocked,
  onCancel,
}: {
  title: string
  body: string
  action: string
  onUnlocked: (result: Unlocked) => void
  onCancel?: () => void
}) {
  const unlock = useServerFn(unlockMyMatch)
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  return (
    <section
      aria-label={title}
      className="mx-auto max-w-sm rounded-[28px] bg-night-2 p-7 text-center shadow-panel"
    >
      <h2 className="font-play text-[28px] leading-tight font-extrabold tracking-tight">
        {title}
      </h2>
      <p className="mt-2 text-moon-soft">{body}</p>
      <form
        className="mt-6"
        onSubmit={async (event) => {
          event.preventDefault()
          setBusy(true)
          setError(null)
          try {
            const result = await unlock({ data: { pin } })
            if (result.ok) {
              onUnlocked(result)
            } else {
              playSound('error')
              vibrate([60, 50, 60])
              setError(result.error)
              setPin('')
            }
          } catch {
            // Usually signed out meanwhile (a PIN reset), or offline.
            setError('That didn’t work. Reload the page and try again.')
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
          variant="primary"
          data-sfx="none"
          busy={busy}
          disabled={pin.length < 4}
          className="mt-6 h-13 w-full rounded-2xl text-[17px]"
        >
          {action}
        </Button>
        {onCancel ? (
          <Button variant="ghost" className="mt-2 w-full" onClick={onCancel}>
            Keep it hidden
          </Button>
        ) : null}
      </form>
    </section>
  )
}
