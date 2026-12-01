import { createFileRoute } from '@tanstack/react-router'
import { DrawPanel } from '#/components/admin/DrawPanel'
import { GiftDayPanel } from '#/components/admin/GiftDayPanel'
import { RecentActivity } from '#/components/admin/RecentActivity'
import { StatTiles } from '#/components/admin/StatTiles'
import {
  getAdminDashboard,
  getAuditLog,
} from '#/server/functions/admin.functions'

export const Route = createFileRoute('/admin/')({
  loader: async ({ context }) => {
    if (!context.adminSignedIn) return null
    const [dashboard, recent] = await Promise.all([
      getAdminDashboard(),
      getAuditLog({ data: { limit: 6 } }),
    ])
    return { ...dashboard, recent }
  },
  component: Overview,
})

function Overview() {
  const data = Route.useLoaderData()
  if (!data) return null
  const { draw, participants, recent } = data

  return (
    <div className="space-y-4 lg:space-y-6">
      <StatTiles draw={draw} members={participants} />
      {/* The draw leads: widest column, first on mobile. */}
      <div className="grid items-start gap-4 lg:gap-6 xl:grid-cols-[3fr_2fr]">
        <DrawPanel draw={draw} memberCount={participants.length} />
        <div className="space-y-4 lg:space-y-6">
          <GiftDayPanel giftDayAt={draw.giftDayAt} />
          <RecentActivity entries={recent} />
        </div>
      </div>
    </div>
  )
}
