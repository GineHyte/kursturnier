'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="page narrow" role="alert">
      <h1>Foul!</h1>
      <p className="lead">Die Seite konnte nicht geladen werden. Prüf dein Internet und versuch es noch einmal.</p>
      <p style={{ marginTop: '1.5rem' }}>
        <button type="button" className="button button-primary" onClick={reset}>
          Noch einmal versuchen
        </button>
      </p>
    </div>
  )
}
