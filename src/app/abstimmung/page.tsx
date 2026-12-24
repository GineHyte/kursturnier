import type { Metadata } from 'next'
import Link from 'next/link'
import { getDb } from '../../lib/db/index.ts'
import { formatDate, plural } from '../../lib/format.ts'
import { currentRound, listClosedRounds } from '../../lib/rounds.ts'
import { currentVoterHash } from '../../lib/voter.ts'
import { VoteForm } from './VoteForm.tsx'
import styles from './vote.module.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Abstimmung',
  description: 'Stimmt ab, welche Spiele beim nächsten Mal drankommen.',
}

export default async function VotePage() {
  const db = getDb()
  const view = currentRound(db, await currentVoterHash())
  const earlier = listClosedRounds(db).filter((r) => r.id !== view?.round.id)

  return (
    <div className="page narrow">
      <h1>Abstimmung</h1>
      {view ? (
        <VoteForm key={view.round.id} view={view} />
      ) : (
        <p className="empty">Gerade gibt es keine Abstimmung. Schaut später noch einmal vorbei.</p>
      )}

      {earlier.length > 0 && (
        <section className={styles.earlier} aria-labelledby="frueher">
          <h2 id="frueher">Frühere Abstimmungen</h2>
          <ul>
            {earlier.map((r) => (
              <li key={r.id}>
                <Link href={`/abstimmung/${r.id}`}>
                  <span className={styles.gameTitle}>{r.title}</span>
                  <span className={styles.meta}>
                    Geschlossen am {formatDate(r.closedAt)}, {plural(r.ballots, 'Person', 'Personen')}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
