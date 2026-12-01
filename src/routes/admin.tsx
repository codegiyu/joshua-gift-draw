import {
  Link,
  Outlet,
  createFileRoute,
  useRouter,
} from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { AdminSignIn } from '#/components/admin/AdminSignIn'
import { Button } from '#/components/ui/Button'
import { pageTitle } from '#/lib/site'
import {
  getAdminStatus,
  signOutAdmin,
} from '#/server/functions/admin.functions'

export const Route = createFileRoute('/admin')({
  // UX only: every admin server function checks the session itself.
  beforeLoad: async () => ({
    adminSignedIn: (await getAdminStatus()).signedIn,
  }),
  head: () => ({
    meta: [
      { title: pageTitle('Admin') },
      { name: 'theme-color', content: '#f3ebdf' },
    ],
  }),
  component: AdminLayout,
})

function AdminLayout() {
  const { adminSignedIn } = Route.useRouteContext()
  if (!adminSignedIn) return <AdminSignIn />
  return (
    <div className="mx-auto min-h-screen w-full max-w-3xl px-4 pb-16 sm:px-6">
      <AdminHeader />
      <Outlet />
    </div>
  )
}

const tabClass =
  'relative rounded-md px-3 py-2 text-sm font-medium text-ink-faint transition-colors hover:text-ink'

function AdminHeader() {
  const router = useRouter()
  const signOut = useServerFn(signOutAdmin)
  const [busy, setBusy] = useState(false)

  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-8 pb-6">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-faint uppercase">
          The Joshua Family Gift Draw
        </p>
        <h1 className="mt-1 font-display text-[32px] leading-none font-semibold tracking-tight">
          Backstage
        </h1>
      </div>
      <nav aria-label="Admin" className="flex items-center gap-1">
        <Link
          to="/admin"
          activeOptions={{ exact: true }}
          className={tabClass}
          activeProps={{ className: 'text-ink bg-card shadow-paper' }}
        >
          Dashboard
        </Link>
        <Link
          to="/admin/audit"
          className={tabClass}
          activeProps={{ className: 'text-ink bg-card shadow-paper' }}
        >
          Audit log
        </Link>
        <Button
          variant="ghost"
          busy={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await signOut()
            } finally {
              setBusy(false)
              await router.invalidate()
            }
          }}
        >
          Sign out
        </Button>
      </nav>
    </header>
  )
}
