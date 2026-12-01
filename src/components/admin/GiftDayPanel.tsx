import { useServerFn } from '@tanstack/react-start'
import { useEffect, useState } from 'react'
import { daysUntil, describeDays } from '#/lib/days-until'
import { useNow } from '#/lib/use-now'
import { Button } from '#/components/ui/Button'
import { FormMessage, TextField } from '#/components/ui/Field'
import {
  formatLagos,
  fromLagosInputValue,
  toLagosInputValue,
} from '#/lib/lagos-time'
import { updateGiftDay } from '#/server/functions/admin.functions'
import { Panel, useAdminAction } from './shared'

export function GiftDayPanel({ giftDayAt }: { giftDayAt: string | null }) {
  const save = useServerFn(updateGiftDay)
  const { run, pending, error } = useAdminAction()
  const [value, setValue] = useState(
    giftDayAt ? toLagosInputValue(giftDayAt) : '',
  )
  const [invalid, setInvalid] = useState<string | null>(null)
  const now = useNow()
  useEffect(
    () => setValue(giftDayAt ? toLagosInputValue(giftDayAt) : ''),
    [giftDayAt],
  )

  return (
    <Panel
      title="Gift day"
      description="The countdown runs to this, and the reveal opens automatically when it arrives."
    >
      {giftDayAt ? (
        <p className="text-[15px] text-moon-soft">
          <span className="font-semibold text-moon">
            {formatLagos(giftDayAt)}
          </span>
          {now !== null ? (
            <span className="text-moon-faint">
              {' '}
              ({describeDays(daysUntil(giftDayAt, now))})
            </span>
          ) : null}
        </p>
      ) : (
        <p className="text-[15px] text-moon-faint">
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
          className="w-full"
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
    </Panel>
  )
}
