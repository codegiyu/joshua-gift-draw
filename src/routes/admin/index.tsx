import { createFileRoute } from '@tanstack/react-router'
import { DrawPanel } from '#/components/admin/DrawPanel'
import { GiftDayPanel } from '#/components/admin/GiftDayPanel'
import { MatchupsPanel } from '#/components/admin/MatchupsPanel'
import { MembersPanel } from '#/components/admin/MembersPanel'
import { getAdminDashboard } from '#/server/functions/admin.functions'

export const Route = createFileRoute('/admin/')({
  loader: ({ context }) => (context.adminSignedIn ? getAdminDashboard() : null),
  component: Dashboard,
})

function Dashboard() {
  const data = Route.useLoaderData()
  if (!data) return null
  const { draw, participants, uploadsEnabled } = data

  return (
    <main>
      <DrawPanel draw={draw} memberCount={participants.length} />
      <GiftDayPanel giftDayAt={draw.giftDayAt} />
      <MembersPanel
        members={participants}
        uploadsEnabled={uploadsEnabled}
        listLocked={draw.status !== 'setup'}
      />
      {draw.status !== 'setup' ? (
        <MatchupsPanel drawn={draw.progress.drawn} />
      ) : null}
    </main>
  )
}
