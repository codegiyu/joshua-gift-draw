import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { daysUntil } from '#/lib/days-until'
import { formatLagos } from '#/lib/lagos-time'
import { useNow } from '#/lib/use-now'
import { card } from './shared'
import type { AdminMember, DrawSummary } from './shared'

function Tile({
  label,
  value,
  detail,
}: {
  label: string
  value: ReactNode
  detail: ReactNode
}) {
  return (
    <div className={`${card} p-4 lg:p-5`}>
      <dt className="text-sm font-medium text-moon-soft">{label}</dt>
      <dd className="mt-2 font-play text-[32px] leading-none font-extrabold tabular-nums lg:text-[40px]">
        {value}
      </dd>
      <dd className="mt-2 text-[13px] text-moon-faint">{detail}</dd>
    </div>
  )
}

export function StatTiles({
  draw,
  members,
}: {
  draw: DrawSummary
  members: Array<AdminMember>
}) {
  const now = useNow()
  const locked = members.filter((m) => m.lockedUntil).length
  const photos = members.filter((m) => m.imageUrl).length
  const days =
    draw.giftDayAt && now !== null ? daysUntil(draw.giftDayAt, now) : null
  const started = draw.status !== 'setup'
  const waiting = draw.progress.total - draw.progress.drawn

  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-6">
      <Tile
        label="Members"
        value={members.length}
        detail={
          members.length === 0
            ? 'Nobody added yet'
            : `${photos} of ${members.length} with a photo`
        }
      />
      <Tile
        label="Slips drawn"
        value={started ? `${draw.progress.drawn}/${draw.progress.total}` : '–'}
        detail={
          started
            ? waiting === 0
              ? 'Everyone has drawn'
              : `${waiting} still to draw`
            : 'The draw hasn’t opened'
        }
      />
      <Tile
        label="Days to gift day"
        value={days === null ? '–' : Math.max(days, 0)}
        detail={draw.giftDayAt ? formatLagos(draw.giftDayAt) : 'No date set'}
      />
      <Tile
        label="Locked out"
        value={locked}
        detail={
          locked > 0 ? (
            <Link
              to="/admin/members"
              className="font-semibold text-marigold underline underline-offset-4"
            >
              Unlock in Members
            </Link>
          ) : (
            'Everyone can sign in'
          )
        }
      />
    </dl>
  )
}
