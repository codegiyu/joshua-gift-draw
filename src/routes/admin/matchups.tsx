import { createFileRoute } from '@tanstack/react-router'
import { MatchupsPanel } from '#/components/admin/MatchupsPanel'
import { pageTitle } from '#/lib/site'
import { getAdminDashboard } from '#/server/functions/admin.functions'

export const Route = createFileRoute('/admin/matchups')({
  loader: ({ context }) => (context.adminSignedIn ? getAdminDashboard() : null),
  head: () => ({ meta: [{ title: pageTitle('Matchups') }] }),
  component: MatchupsPage,
})

function MatchupsPage() {
  const data = Route.useLoaderData()
  if (!data) return null
  return <MatchupsPanel drawn={data.draw.progress.drawn} />
}
