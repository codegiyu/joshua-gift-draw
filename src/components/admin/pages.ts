import type { IconName } from '#/components/ui/Icon'

export const ADMIN_PAGES = [
  {
    to: '/admin',
    label: 'Overview',
    icon: 'overview',
    description: 'Where the draw stands, and what happens next.',
  },
  {
    to: '/admin/members',
    label: 'Members',
    icon: 'members',
    description: 'Who’s taking part: photos, PINs and wishlists.',
  },
  {
    to: '/admin/matchups',
    label: 'Matchups',
    icon: 'matchups',
    description: 'Kept sealed. Opening it is recorded in the audit log.',
  },
  {
    to: '/admin/audit',
    label: 'Audit log',
    icon: 'audit',
    description: 'Everything that has happened, newest first.',
  },
] as const satisfies ReadonlyArray<{
  to: string
  label: string
  icon: IconName
  description: string
}>

export type AdminPage = (typeof ADMIN_PAGES)[number]

/** The page for a pathname (trailing slash tolerated); Overview if unknown. */
export function adminPage(pathname: string): AdminPage {
  const path = pathname.replace(/\/+$/, '')
  return ADMIN_PAGES.find((page) => page.to === path) ?? ADMIN_PAGES[0]
}
