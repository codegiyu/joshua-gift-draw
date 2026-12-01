import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { Button } from '#/components/ui/Button'
import { playSound } from '#/lib/sound'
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
        className="font-play text-[26px] leading-tight font-extrabold tracking-tight"
      >
        Your wishlist
      </h2>
      <p className="mt-1 text-[15px] text-moon-soft">
        Whoever drew you will see this. Drop hints: sizes, colours, the thing
        you keep almost buying.
      </p>
      <form
        className="mt-4"
        onSubmit={async (event) => {
          event.preventDefault()
          setBusy(true)
          setMessage(null)
          try {
            const result = await save({ data: { wishlist: value } })
            if (result.ok) {
              setSaved(value.trim())
              playSound('save')
              setMessage({ tone: 'success', text: 'Saved.' })
            } else setMessage({ tone: 'error', text: result.error })
          } catch {
            setMessage({ tone: 'error', text: 'Couldn’t save. Try again.' })
          } finally {
            setBusy(false)
          }
        }}
      >
        <label htmlFor="wishlist" className="sr-only">
          Wishlist
        </label>
        <textarea
          id="wishlist"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setMessage(null)
          }}
          maxLength={500}
          rows={4}
          placeholder="e.g. A good novel, anything purple, size M"
          className="w-full rounded-2xl bg-paper px-4 py-3 text-[16px] leading-relaxed text-night shadow-slip placeholder:text-night/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-marigold"
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <p
            role={message?.tone === 'error' ? 'alert' : 'status'}
            className={`text-[15px] font-medium ${message?.tone === 'error' ? 'text-hibiscus' : 'text-leaf'}`}
          >
            {message?.text}
          </p>
          <Button
            type="submit"
            variant="primary"
            busy={busy}
            disabled={value.trim() === saved}
          >
            Save
          </Button>
        </div>
      </form>
    </section>
  )
}
