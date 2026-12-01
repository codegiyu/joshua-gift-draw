import { useServerFn } from '@tanstack/react-start'
import { useEffect, useState } from 'react'
import { Button } from '#/components/ui/Button'
import { FormMessage, TextField } from '#/components/ui/Field'
import {
  formatLagos,
  fromLagosInputValue,
  toLagosInputValue,
} from '#/lib/lagos-time'
import { updateGiftDay } from '#/server/functions/admin.functions'
import { Panel, card, useAdminAction } from './shared'

function relative(iso: string, now: number): string {
  const days = Math.round((new Date(iso).getTime() - now) / 86_400_000)
  if (days > 1) return `in ${days} days`
  if (days === 1) return 'tomorrow'
  if (days === 0) return 'today'
  return 'passed'
}

export function GiftDayPanel({ giftDayAt }: { giftDayAt: string | null }) {
  const save = useServerFn(updateGiftDay)
  const { run, pending, error } = useAdminAction()
  const [value, setValue] = useState(
    giftDayAt ? toLagosInputValue(giftDayAt) : '',
  )
  const [invalid, setInvalid] = useState<string | null>(null)
  // Relative time only after mount, so server and client render the same HTML.
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => setNow(Date.now()), [])
  useEffect(
    () => setValue(giftDayAt ? toLagosInputValue(giftDayAt) : ''),
    [giftDayAt],
  )

  return (
    <Panel
      title="Gift day"
      description="The countdown runs to this, and the reveal opens automatically when it arrives."
    >
      <div className={`${card} p-5 sm:p-6`}>
        {giftDayAt ? (
          <p className="text-[15px] text-ink-soft">
            <span className="font-semibold text-ink">
              {formatLagos(giftDayAt)}
            </span>
            {now !== null ? (
              <span className="text-ink-faint">
                {' '}
                · {relative(giftDayAt, now)}
              </span>
            ) : null}
          </p>
        ) : (
          <p className="text-[15px] text-ink-faint">
            Not set yet. The countdown stays hidden until it is.
          </p>
        )}

        <form
          className="mt-4 flex flex-wrap items-end gap-2"
          onSubmit={async (event) => {
            event.preventDefault()
            const iso = fromLagosInputValue(value)
            if (!iso) {
              setInvalid('Pick a date and time.')
              return
            }
            setInvalid(null)
            await run('save', () => save({ data: { giftDayAt: iso } }))
          }}
        >
          <TextField
            label="Date and time (Lagos)"
            type="datetime-local"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            error={invalid}
            className="min-w-56 flex-1"
          />
          <Button type="submit" variant="primary" busy={pending === 'save'}>
            Save
          </Button>
          {giftDayAt ? (
            <Button
              variant="ghost"
              busy={pending === 'clear'}
              onClick={() =>
                run('clear', () => save({ data: { giftDayAt: null } }))
              }
            >
              Clear
            </Button>
          ) : null}
        </form>
        {error ? (
          <div className="mt-3">
            <FormMessage tone="error">{error}</FormMessage>
          </div>
        ) : null}
      </div>
    </Panel>
  )
}
