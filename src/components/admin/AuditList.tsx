import { describeAudit } from '#/lib/audit-describe'
import type { AuditTone } from '#/lib/audit-describe'
import type { getAuditLog } from '#/server/functions/admin.functions'

export type Entry = NonNullable<Awaited<ReturnType<typeof getAuditLog>>>[number]

const markerTone: Record<AuditTone, string> = {
  neutral: 'bg-moon-faint',
  good: 'bg-leaf',
  warn: 'bg-marigold',
  alert: 'bg-hibiscus',
}

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

const shortDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos',
  day: 'numeric',
  month: 'short',
})

/** `withDate` shows the day too, for lists that aren't grouped by day. */
export function AuditList({
  entries,
  withDate = false,
}: {
  entries: Array<Entry>
  withDate?: boolean
}) {
  return (
    <ol className="divide-y divide-line">
      {entries.map((entry) => {
        const { text, tone } = describeAudit(entry)
        const at = new Date(entry.at)
        return (
          <li key={entry.id} className="flex items-baseline gap-3 py-2.5">
            <span
              aria-hidden
              className={`relative -top-px size-2 shrink-0 rounded-full ${markerTone[tone]}`}
            />
            <span className="min-w-0 flex-1 text-[15px]">{text}</span>
            <time
              dateTime={entry.at}
              className="shrink-0 text-[13px] text-moon-faint tabular-nums"
            >
              {withDate ? `${shortDate.format(at)}, ` : ''}
              {timeFormat.format(at)}
            </time>
          </li>
        )
      })}
    </ol>
  )
}
