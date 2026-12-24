'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { NavItem } from '../lib/nav.ts'

export function NavLinks({ items, label, className }: { items: NavItem[]; label: string; className: string }) {
  const pathname = usePathname()
  // The longest matching entry is the current one, so /admin does not stay active on /admin/kurse.
  const current = items
    .filter((i) => pathname === i.href || (i.href !== '/' && pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]

  return (
    <nav aria-label={label} className={className}>
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} aria-current={current?.href === item.href ? 'page' : undefined}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
