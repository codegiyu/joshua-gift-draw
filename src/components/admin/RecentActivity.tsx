import { Link } from '@tanstack/react-router'
import { AuditList } from './AuditList'
import type { Entry } from './AuditList'
import { Panel } from './shared'

export function RecentActivity({ entries }: { entries: Array<Entry> }) {
  return (
    <Panel
      title="Recent activity"
      aside={
        <Link
          to="/admin/audit"
          className="text-sm font-semibold text-marigold underline-offset-4 hover:underline"
        >
          Full log
        </Link>
      }
    >
      {entries.length === 0 ? (
        <p className="text-sm text-moon-faint">
          Nothing yet. Activity shows up as it happens.
        </p>
      ) : (
        <AuditList entries={entries} withDate />
      )}
    </Panel>
  )
}
