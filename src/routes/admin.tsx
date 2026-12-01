import { Outlet, createFileRoute } from '@tanstack/react-router'
import { AdminShell } from '#/components/admin/AdminShell'
import { AdminSignIn } from '#/components/admin/AdminSignIn'
import { pageTitle } from '#/lib/site'
import { getAdminStatus } from '#/server/functions/admin.functions'

export const Route = createFileRoute('/admin')({
  // UX only: every admin server function checks the session itself.
  beforeLoad: async () => ({
    adminSignedIn: (await getAdminStatus()).signedIn,
  }),
  head: () => ({ meta: [{ title: pageTitle('Admin') }] }),
  component: AdminLayout,
})

function AdminLayout() {
  const { adminSignedIn } = Route.useRouteContext()
  if (!adminSignedIn) return <AdminSignIn />
  return (
    <AdminShell>
      <Outlet />
    </AdminShell>
  )
}
