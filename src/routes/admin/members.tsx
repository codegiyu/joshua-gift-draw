import { createFileRoute } from '@tanstack/react-router'
import { MembersPanel } from '#/components/admin/MembersPanel'
import { pageTitle } from '#/lib/site'
import { getAdminDashboard } from '#/server/functions/admin.functions'

export const Route = createFileRoute('/admin/members')({
  loader: ({ context }) => (context.adminSignedIn ? getAdminDashboard() : null),
  head: () => ({ meta: [{ title: pageTitle('Members') }] }),
  component: MembersPage,
})

function MembersPage() {
  const data = Route.useLoaderData()
  if (!data) return null
  return (
    <MembersPanel
      members={data.participants}
      uploadsEnabled={data.uploadsEnabled}
      listLocked={data.draw.status !== 'setup'}
    />
  )
}
