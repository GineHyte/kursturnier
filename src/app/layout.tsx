import type { Metadata, Viewport } from 'next'
import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from 'next/font/google'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { NavLinks } from '../components/NavLinks.tsx'
import { NAV } from '../lib/nav.ts'
import './globals.css'

const body = Sofia_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-body', display: 'swap' })
const paint = Sofia_Sans_Extra_Condensed({ subsets: ['latin', 'latin-ext'], weight: '800', variable: '--font-paint', display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'Rangliste · Kursturnier', template: '%s · Kursturnier' },
  description: 'Das Turnier der Kurse am Studienkolleg: Punkte, Rangliste und Abstimmung über die nächsten Spiele.',
  applicationName: 'Kursturnier',
}

export const viewport: Viewport = { themeColor: '#0E5F48', colorScheme: 'dark' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de" className={`${body.variable} ${paint.variable}`} suppressHydrationWarning>
      <body>
        <a className="skip-link" href="#inhalt">
          Zum Inhalt springen
        </a>
        <svg className="court" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g fill="none" strokeWidth="4">
            <path stroke="#1D7459" d="M90 -10V810M1110 -10V810M90 400H1110" />
            <circle stroke="#1D7459" cx="600" cy="400" r="130" />
            <path stroke="#2B6E78" d="M-10 130H250a270 270 0 0 1 0 540H-10" />
            <path stroke="#56704A" d="M1210 60H880V740H1210" />
          </g>
        </svg>
        <header className="site-header">
          <Link href="/" className="brand">
            Kursturnier
          </Link>
          <NavLinks items={NAV} label="Hauptnavigation" className="site-nav" />
        </header>
        <main id="inhalt" tabIndex={-1}>
          {children}
        </main>
        <footer className="site-footer">
          <p>Studienkolleg · Turnier der Kurse</p>
          <Link href="/admin">Verwaltung</Link>
        </footer>
      </body>
    </html>
  )
}
