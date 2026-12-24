export type NavItem = { href: string; label: string }

/** Public pages. Add new pages here; header and 404 page follow automatically. */
export const NAV: NavItem[] = [
  { href: '/', label: 'Rangliste' },
  { href: '/abstimmung', label: 'Abstimmung' },
]

export const ADMIN_NAV: NavItem[] = [
  { href: '/admin', label: 'Punkte' },
  { href: '/admin/kurse', label: 'Kurse' },
  { href: '/admin/spiele', label: 'Spiele' },
  { href: '/admin/abstimmungen', label: 'Abstimmungen' },
]
