import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { Button } from '#/components/ui/Button'
import { ConfirmDialog } from '#/components/ui/ConfirmDialog'
import { FormMessage } from '#/components/ui/Field'
import {
  closeTheDraw,
  openTheDraw,
  resetTheDraw,
  updateReveal,
} from '#/server/functions/admin.functions'
import { SlipRow } from './SlipRow'
import { card, useAdminAction } from './shared'
import type { DrawSummary } from './shared'

type Confirm = 'close' | 'reveal' | 'reset' | null

const statusLabel: Record<DrawSummary['status'], string> = {
  setup: 'Not started',
  open: 'Drawing',
  closed: 'Closed',
  revealed: 'Revealed',
}

const statusTone: Record<DrawSummary['status'], string> = {
  setup: 'bg-white/10 text-moon-soft',
  open: 'bg-marigold/15 text-marigold',
  closed: 'bg-leaf/15 text-leaf',
  revealed: 'bg-hibiscus/15 text-hibiscus-soft',
}

export function DrawPanel({
  draw,
  memberCount,
}: {
  draw: DrawSummary
  memberCount: number
}) {
  const { run, pending, error } = useAdminAction()
  const [confirm, setConfirm] = useState<Confirm>(null)
  const open = useServerFn(openTheDraw)
  const close = useServerFn(closeTheDraw)
  const reset = useServerFn(resetTheDraw)
  const reveal = useServerFn(updateReveal)

  const { drawn, total } = draw.progress
  const slips = draw.status === 'setup' ? memberCount : total
  const everyoneDrawn = total > 0 && drawn === total

  const headline =
    draw.status === 'setup'
      ? `${memberCount} ${memberCount === 1 ? 'member' : 'members'} ready`
      : `${drawn} of ${total} slips drawn`

  const subline = {
    setup:
      memberCount < 3
        ? 'Add at least 3 members, then open the draw.'
        : 'Open the draw when everyone has their PIN.',
    open: everyoneDrawn
      ? 'Everyone has drawn.'
      : 'Members can sign in and pick a slip.',
    closed: everyoneDrawn
      ? 'Everyone has drawn. The reveal opens on gift day.'
      : 'Paused. Nobody can draw until you reopen it.',
    revealed: 'Everyone can now see who drew them.',
  }[draw.status]

  const closeDialog = () => setConfirm(null)

  return (
    <section aria-label="The draw" className={`${card} p-5 lg:p-8`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-play text-xl font-extrabold tracking-tight">
          The draw
        </h2>
        <span
          className={`rounded-full px-3 py-1 text-[13px] font-semibold ${statusTone[draw.status]}`}
        >
          {statusLabel[draw.status]}
        </span>
      </div>

      <p className="mt-6 font-play text-[36px] leading-[1.05] font-extrabold tracking-tight tabular-nums lg:text-[48px]">
        {headline}
      </p>
      <p className="mt-3 text-base text-moon-soft">{subline}</p>

      <div className="mt-7">
        <SlipRow total={slips} drawn={draw.status === 'setup' ? 0 : drawn} />
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        {draw.status === 'setup' ? (
          <Button
            variant="primary"
            disabled={memberCount < 3}
            busy={pending === 'open'}
            onClick={() => run('open', () => open())}
          >
            Open the draw
          </Button>
        ) : null}
        {draw.status === 'open' ? (
          <Button onClick={() => setConfirm('close')}>Pause the draw</Button>
        ) : null}
        {draw.status === 'closed' && !everyoneDrawn ? (
          <Button
            variant="primary"
            busy={pending === 'open'}
            onClick={() => run('open', () => open())}
          >
            Reopen the draw
          </Button>
        ) : null}
        {draw.status === 'open' || draw.status === 'closed' ? (
          <Button onClick={() => setConfirm('reveal')}>Reveal now</Button>
        ) : null}
        {draw.status === 'revealed' ? (
          <Button
            busy={pending === 'hide'}
            onClick={() =>
              run('hide', () => reveal({ data: { revealed: false } }))
            }
          >
            Hide the reveal
          </Button>
        ) : null}
      </div>

      {error ? (
        <div className="mt-3">
          <FormMessage tone="error">{error}</FormMessage>
        </div>
      ) : null}

      {draw.status !== 'setup' ? (
        <details className="group mt-6 border-t border-line pt-4">
          <summary className="cursor-pointer list-none py-1 text-sm font-medium text-moon-faint transition-colors hover:text-hibiscus-soft">
            <span className="inline-block transition-transform duration-150 group-open:rotate-90">
              ›
            </span>{' '}
            Start over
          </summary>
          <p className="mt-2 text-sm text-moon-soft">
            Clears every pick and unlocks the member list. Members will draw
            again from scratch. The gift day is kept.
          </p>
          <Button
            variant="danger"
            className="mt-3"
            onClick={() => setConfirm('reset')}
          >
            Reset the draw
          </Button>
        </details>
      ) : null}

      <ConfirmDialog
        open={confirm === 'close'}
        title="Pause the draw?"
        confirmLabel="Pause"
        busy={pending === 'close'}
        onClose={closeDialog}
        onConfirm={async () => {
          await run('close', () => close())
          closeDialog()
        }}
      >
        Members who haven’t drawn yet won’t be able to until you reopen it.
        Nothing is lost.
      </ConfirmDialog>

      <ConfirmDialog
        open={confirm === 'reveal'}
        title="Reveal everything now?"
        confirmLabel="Reveal now"
        busy={pending === 'reveal'}
        onClose={closeDialog}
        onConfirm={async () => {
          await run('reveal', () => reveal({ data: { revealed: true } }))
          closeDialog()
        }}
      >
        Everyone will see who drew them, before gift day.
        {!everyoneDrawn ? ' Not everyone has drawn yet.' : ''}
      </ConfirmDialog>

      <ConfirmDialog
        open={confirm === 'reset'}
        title="Reset the whole draw?"
        confirmLabel="Reset"
        tone="danger"
        requireText="RESET"
        busy={pending === 'reset'}
        onClose={closeDialog}
        onConfirm={async () => {
          await run('reset', () => reset({ data: { confirm: 'RESET' } }))
          closeDialog()
        }}
      >
        All {drawn} {drawn === 1 ? 'pick' : 'picks'} will be deleted. This can’t
        be undone.
      </ConfirmDialog>
    </section>
  )
}
