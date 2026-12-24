import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { NavLinks } from '../../../components/NavLinks.tsx'
import { ADMIN_NAV } from '../../../lib/nav.ts'
import { logout } from '../actions.ts'
import styles from '../admin.module.css'

export const metadata: Metadata = { robots: { index: false } }

// Navigation only. Every page below verifies the session itself.
export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`page ${styles.admin}`}>
      <div className={styles.bar}>
        <NavLinks items={ADMIN_NAV} label="Verwaltung" className={styles.tabs!} />
        <form action={logout}>
          <button type="submit" className="button button-plain">
            Abmelden
          </button>
        </form>
      </div>
      {children}
    </div>
  )
}
