import { Link, useRouter, useRouterState } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '#/components/ui/Button'
import { Icon } from '#/components/ui/Icon'
import { signOutAdmin } from '#/server/functions/admin.functions'
import { ADMIN_PAGES, adminPage } from './pages'

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <img src="/icon.svg" alt="" width={40} height={40} className="size-10" />
      <div>
        <p className="font-play text-xl leading-tight font-extrabold">
          Backstage
        </p>
        <p className="text-[13px] text-moon-faint">Joshua Gift Draw</p>
      </div>
    </div>
  )
}

const itemClass =
  'relative flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors'

/** The same navigation fills the desktop sidebar and the mobile drawer. */
function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter()
  const signOut = useServerFn(signOutAdmin)
  const [leaving, setLeaving] = useState(false)

  return (
    <div className="flex flex-1 flex-col gap-6">
      <nav aria-label="Admin">
        <ul className="space-y-1">
          {ADMIN_PAGES.map((page) => (
            <li key={page.to}>
              <Link
                to={page.to}
                onClick={onNavigate}
                activeOptions={{ exact: true, includeSearch: false }}
                className={itemClass}
                activeProps={{
                  // A bar and heavier weight as well as colour.
                  className:
                    'bg-night-3 font-semibold text-moon before:absolute before:inset-y-2.5 before:left-0 before:w-1 before:rounded-full before:bg-marigold',
                }}
                inactiveProps={{
                  className:
                    'font-medium text-moon-soft hover:bg-white/6 hover:text-moon',
                }}
              >
                <Icon name={page.icon} />
                {page.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-auto space-y-1 border-t border-line pt-4">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className={`${itemClass} font-medium text-moon-soft hover:bg-white/6 hover:text-moon`}
        >
          <Icon name="external" />
          Family app
        </a>
        <button
          type="button"
          disabled={leaving}
          className={`${itemClass} w-full font-medium text-moon-soft hover:bg-white/6 hover:text-moon disabled:text-moon-faint`}
          onClick={async () => {
            setLeaving(true)
            try {
              await signOut()
            } finally {
              setLeaving(false)
              await router.invalidate()
            }
          }}
        >
          <Icon name="sign-out" />
          {leaving ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </div>
  )
}

/**
 * Mobile navigation. A native modal <dialog> gives the focus trap, Escape to
 * close and focus return to the menu button without hand-rolling them.
 */
function Drawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // Widening to desktop shows the sidebar, so the drawer must go.
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)')
    const sync = () => {
      if (desktop.matches) onClose()
    }
    desktop.addEventListener('change', sync)
    return () => desktop.removeEventListener('change', sync)
  }, [onClose])

  return (
    <dialog
      ref={ref}
      id="admin-drawer"
      aria-label="Menu"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
      className="m-0 h-dvh max-h-none w-[min(19rem,85vw)] bg-night-2 p-0 text-moon shadow-panel open:animate-[drawer-in_0.25s_var(--ease-out-soft)]"
    >
      <div className="flex h-full flex-col gap-6 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-3">
          <Brand />
          <Button
            variant="ghost"
            className="px-0"
            aria-label="Close menu"
            onClick={onClose}
          >
            <Icon name="close" />
          </Button>
        </div>
        <SidebarNav onNavigate={onClose} />
      </div>
    </dialog>
  )
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const page = adminPage(pathname)
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  return (
    <div className="min-h-dvh bg-night lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 overflow-y-auto border-r border-line bg-night-2 p-4 lg:flex">
        <Brand />
        <SidebarNav />
      </aside>

      <div className="relative isolate min-w-0">
        {/* A faint echo of the family app's sky. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(90%_100%_at_50%_0%,rgb(52_40_122/0.7),transparent)]"
        />
        <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-line bg-night/90 px-4 backdrop-blur lg:static lg:h-auto lg:border-0 lg:bg-transparent lg:px-10 lg:pt-10 lg:backdrop-blur-none">
          <Button
            variant="secondary"
            className="px-0 lg:hidden"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="admin-drawer"
            onClick={() => setMenuOpen(true)}
          >
            <Icon name="menu" />
          </Button>
          <div className="min-w-0">
            <h1 className="truncate font-play text-2xl leading-tight font-extrabold tracking-tight lg:text-[40px]">
              {page.label}
            </h1>
            <p className="mt-1 hidden text-[15px] text-moon-soft lg:block">
              {page.description}
            </p>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-16 lg:px-10 lg:pt-8">
          {children}
        </main>
      </div>

      <Drawer open={menuOpen} onClose={closeMenu} />
    </div>
  )
}
