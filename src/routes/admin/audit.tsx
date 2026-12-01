import { Link, createFileRoute } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { card } from '#/components/admin/shared'
import { Button } from '#/components/ui/Button'
import { pageTitle } from '#/lib/site'
import { AUDIT_FILTERS, describeAudit } from '#/lib/audit-describe'
import type { AuditFilter, AuditTone } from '#/lib/audit-describe'
import { getAuditLog } from '#/server/functions/admin.functions'

const PAGE = 50

const searchSchema = z.object({
  filter: z
    .enum(['all', 'signins', 'members', 'draw', 'peeks'])
    .catch('all')
    .default('all'),
})

export const Route = createFileRoute('/admin/audit')({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ filter: search.filter }),
  loader: ({ context, deps }) =>
    context.adminSignedIn
      ? getAuditLog({
          data: { limit: PAGE, actions: AUDIT_FILTERS[deps.filter].actions },
        })
      : null,
  head: () => ({ meta: [{ title: pageTitle('Audit log') }] }),
  component: AuditPage,
})

type Entry = NonNullable<Awaited<ReturnType<typeof getAuditLog>>>[number]

const markerTone: Record<AuditTone, string> = {
  neutral: 'bg-ink-ghost',
  good: 'bg-pine',
  warn: 'bg-twine',
  alert: 'bg-ribbon',
}

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

/** Groups consecutive entries by Lagos calendar day. */
function byDay(entries: Array<Entry>) {
  const groups: Array<{ day: string; entries: Array<Entry> }> = []
  for (const entry of entries) {
    const day = dayFormat.format(new Date(entry.at))
    const last = groups.at(-1)
    if (last && last.day === day) last.entries.push(entry)
    else groups.push({ day, entries: [entry] })
  }
  return groups
}

function AuditPage() {
  const first = Route.useLoaderData()
  const { filter } = Route.useSearch()
  const fetchMore = useServerFn(getAuditLog)
  const [entries, setEntries] = useState<Array<Entry>>(first ?? [])
  const [hasMore, setHasMore] = useState((first?.length ?? 0) === PAGE)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setEntries(first ?? [])
    setHasMore((first?.length ?? 0) === PAGE)
  }, [first])

  return (
    <main>
      <div
        className="mb-4 flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Filter"
      >
        {(Object.keys(AUDIT_FILTERS) as Array<AuditFilter>).map((key) => (
          <Link
            key={key}
            to="/admin/audit"
            search={{ filter: key }}
            role="tab"
            aria-selected={filter === key}
            className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors ${
              filter === key
                ? 'bg-ink text-card'
                : 'bg-card text-ink-soft shadow-paper hover:text-ink'
            }`}
          >
            {AUDIT_FILTERS[key].label}
          </Link>
        ))}
      </div>

      {entries.length === 0 ? (
        <div className={`${card} p-8 text-center`}>
          <p className="font-display text-lg font-semibold">Nothing here yet</p>
          <p className="mt-1 text-sm text-ink-faint">
            Activity shows up as it happens.
          </p>
        </div>
      ) : (
        <div className={`${card} p-5 sm:p-6`}>
          {byDay(entries).map((group) => (
            <section key={group.day} className="mt-6 first:mt-0">
              <h2 className="mb-2 text-[11px] font-semibold tracking-[0.14em] text-ink-faint uppercase">
                {group.day}
              </h2>
              <ol className="relative">
                {group.entries.map((entry) => {
                  const { text, tone } = describeAudit(entry)
                  return (
                    <li
                      key={entry.id}
                      className="flex items-baseline gap-3 py-1.5"
                    >
                      <span
                        aria-hidden
                        className={`relative top-[-1px] size-2 shrink-0 rounded-full ${markerTone[tone]}`}
                      />
                      <span className="flex-1 text-[15px] text-ink">
                        {text}
                      </span>
                      <time
                        dateTime={entry.at}
                        className="shrink-0 text-[13px] text-ink-faint tabular-nums"
                      >
                        {timeFormat.format(new Date(entry.at))}
                      </time>
                    </li>
                  )
                })}
              </ol>
            </section>
          ))}

          {hasMore ? (
            <div className="mt-5 border-t border-line pt-4 text-center">
              <Button
                busy={loading}
                onClick={async () => {
                  setLoading(true)
                  setError(null)
                  try {
                    const more = await fetchMore({
                      data: {
                        limit: PAGE,
                        before: entries.at(-1)?.id,
                        actions: AUDIT_FILTERS[filter].actions,
                      },
                    })
                    setEntries((current) => [...current, ...more])
                    setHasMore(more.length === PAGE)
                  } catch {
                    setError(
                      'Couldn’t load more. Your session may have expired.',
                    )
                  } finally {
                    setLoading(false)
                  }
                }}
              >
                Load older
              </Button>
              {error ? (
                <p className="mt-2 text-[13px] text-wine">{error}</p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </main>
  )
}
