import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { Button } from '#/components/ui/Button'
import { FormMessage, TextAreaField } from '#/components/ui/Field'
import { updateMyWishlist } from '#/server/functions/member.functions'

/** Your own wishlist: whoever drew you sees it on their slip. */
export function WishlistEditor({ initial }: { initial: string }) {
  const save = useServerFn(updateMyWishlist)
  const [value, setValue] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{
    tone: 'error' | 'success'
    text: string
  } | null>(null)

  return (
    <section aria-labelledby="wishlist-title" className="mx-auto max-w-sm">
      <h2
        id="wishlist-title"
        className="font-display text-xl font-semibold tracking-tight"
      >
        Your wishlist
      </h2>
      <p className="mt-0.5 text-sm text-ink-faint">
        Whoever drew you will see this. Leave hints, sizes, favourite colours.
      </p>
      <form
        className="mt-3 rounded-2xl bg-card p-4 shadow-paper"
        onSubmit={async (event) => {
          event.preventDefault()
          setBusy(true)
          setMessage(null)
          try {
            const result = await save({ data: { wishlist: value } })
            if (result.ok) {
              setSaved(value.trim())
              setMessage({ tone: 'success', text: 'Saved.' })
            } else setMessage({ tone: 'error', text: result.error })
          } catch {
            setMessage({ tone: 'error', text: 'Couldn’t save. Try again.' })
          } finally {
            setBusy(false)
          }
        }}
      >
        <TextAreaField
          label="Wishlist"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setMessage(null)
          }}
          maxLength={500}
          placeholder="e.g. A good novel, anything purple, size M"
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          {message ? (
            <FormMessage tone={message.tone}>{message.text}</FormMessage>
          ) : (
            <span />
          )}
          <Button type="submit" busy={busy} disabled={value.trim() === saved}>
            Save
          </Button>
        </div>
      </form>
    </section>
  )
}
