import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { ConfirmDialog } from '#/components/ui/ConfirmDialog'
import { FormMessage } from '#/components/ui/Field'
import { revealMatchups } from '#/server/functions/admin.functions'
import { card } from './shared'

type Pairs = Extract<
  Awaited<ReturnType<typeof revealMatchups>>,
  { ok: true }
>['data']

/**
 * The secret list stays in a sealed envelope. Breaking the seal fetches it
 * (and writes an audit entry); resealing just forgets it in the browser.
 */
export function MatchupsPanel({ drawn }: { drawn: number }) {
  const fetchPairs = useServerFn(revealMatchups)
  const [pairs, setPairs] = useState<Pairs | null>(null)
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <div className="mx-auto max-w-2xl">
      {pairs ? (
        <div className={`${card} p-5 lg:p-6`}>
          <h2 className="mb-2 font-play text-xl font-extrabold">
            Who drew whom
          </h2>
          <ul className="divide-y divide-line">
            {pairs.map(({ giver, recipient }) => (
              <li
                key={giver.id}
                className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <Avatar
                  gender={giver.gender}
                  imageUrl={giver.imageUrl}
                  size={32}
                />
                <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                  {giver.name}
                </span>
                <span aria-label="is buying for" className="text-marigold">
                  →
                </span>
                <span className="min-w-0 flex-1 truncate text-right text-[15px] font-medium">
                  {recipient.name}
                </span>
                <Avatar
                  gender={recipient.gender}
                  imageUrl={recipient.imageUrl}
                  size={32}
                />
              </li>
            ))}
          </ul>
          <Button
            variant="ghost"
            className="mt-4"
            onClick={() => setPairs(null)}
          >
            Reseal the envelope
          </Button>
        </div>
      ) : (
        <div
          className={`${card} relative overflow-hidden px-6 py-10 text-center`}
        >
          {/* Envelope flap */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-28 bg-night-3 [clip-path:polygon(0_0,100%_0,50%_100%)]"
          />
          {/* Wax seal */}
          <div
            aria-hidden
            className="relative mx-auto mt-8 grid size-18 place-items-center rounded-full bg-hibiscus font-play text-3xl font-extrabold text-night shadow-[inset_0_-3px_0_rgb(0_0_0/0.2),0_8px_20px_-6px_rgb(0_0_0/0.6)]"
          >
            J
          </div>
          <h2 className="mt-6 font-play text-2xl font-extrabold">
            Sealed envelope
          </h2>
          <p className="mt-2 text-[15px] text-moon-soft">
            {drawn === 0
              ? 'Nothing inside yet. Pairs appear here as members draw.'
              : `${drawn} ${drawn === 1 ? 'pair' : 'pairs'} inside.`}
          </p>
          {drawn > 0 ? (
            <Button className="mt-4" onClick={() => setAsking(true)}>
              Break the seal
            </Button>
          ) : null}
          {error ? (
            <div className="mt-3">
              <FormMessage tone="error">{error}</FormMessage>
            </div>
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={asking}
        title="Break the seal?"
        confirmLabel="Show me"
        busy={busy}
        onClose={() => setAsking(false)}
        onConfirm={async () => {
          setBusy(true)
          setError(null)
          try {
            const result = await fetchPairs()
            if (result.ok) setPairs(result.data)
            else setError(result.error)
          } catch {
            setError('That didn’t go through. Your session may have expired.')
          } finally {
            setBusy(false)
            setAsking(false)
          }
        }}
      >
        You’ll see every pairing. This is written to the audit log with the time
        you opened it.
      </ConfirmDialog>
    </div>
  )
}
