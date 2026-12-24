import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Seite nicht gefunden' }

export default function NotFound() {
  return (
    <div className="page narrow">
      <h1>Aus!</h1>
      <h2>Diese Seite ist außerhalb des Spielfelds.</h2>
      <p className="lead">Die Adresse gibt es nicht. Vielleicht ein Tippfehler?</p>
      <p style={{ marginTop: '1.5rem' }}>
        <Link href="/" className="button button-primary">
          Zur Rangliste
        </Link>
      </p>
    </div>
  )
}
