import { Link, createFileRoute } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { AuditList } from '#/components/admin/AuditList'
import type { Entry } from '#/components/admin/AuditList'
import { card } from '#/components/admin/shared'
import { Button } from '#/components/ui/Button'
import { pageTitle } from '#/lib/site'
import { AUDIT_FILTERS } from '#/lib/audit-describe'
import type { AuditFilter } from '#/lib/audit-describe'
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

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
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
    <div className="max-w-3xl">
      <nav aria-label="Filter activity" className="mb-4">
        <ul className="flex flex-wrap gap-2">
          {(Object.keys(AUDIT_FILTERS) as Array<AuditFilter>).map((key) => (
            <li key={key}>
              <Link
                to="/admin/audit"
                search={{ filter: key }}
                aria-current={filter === key ? 'true' : undefined}
                className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors ${
                  filter === key
                    ? 'bg-moon text-night'
                    : 'bg-white/8 text-moon-soft hover:bg-white/14 hover:text-moon'
                }`}
              >
                {AUDIT_FILTERS[key].label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {entries.length === 0 ? (
        <div className={`${card} p-8 text-center`}>
          <p className="font-play text-xl font-extrabold">Nothing here yet</p>
          <p className="mt-1 text-sm text-moon-faint">
            Activity shows up as it happens.
          </p>
        </div>
      ) : (
        <div className={`${card} p-5 lg:p-6`}>
          {byDay(entries).map((group) => (
            <section key={group.day} className="mt-6 first:mt-0">
              <h2 className="mb-1 font-play text-lg font-extrabold">
                {group.day}
              </h2>
              <AuditList entries={group.entries} />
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
                <p className="mt-2 text-[13px] text-hibiscus-soft">{error}</p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
