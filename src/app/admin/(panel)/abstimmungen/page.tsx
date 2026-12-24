import type { Metadata } from 'next'
import Link from 'next/link'
import { ActionForm, SubmitButton } from '../../../../components/ActionForm.tsx'
import { requireAdmin } from '../../../../lib/auth.ts'
import { getDb } from '../../../../lib/db/index.ts'
import { ROUND_STATUS_LABEL, plural } from '../../../../lib/format.ts'
import { listGames } from '../../../../lib/games.ts'
import { listRounds } from '../../../../lib/rounds.ts'
import { addRound } from '../../actions.ts'
import styles from '../../admin.module.css'
import { RoundFields } from './RoundFields.tsx'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Abstimmungen verwalten' }

export default async function RoundsPage() {
  await requireAdmin()
  const db = getDb()
  const rounds = listRounds(db)
  const games = listGames(db)

  return (
    <>
      <h1 className={styles.title}>Abstimmungen</h1>
      {rounds.length === 0 ? (
        <p className="empty">Noch keine Abstimmung.</p>
      ) : (
        <ul className={styles.rows}>
          {rounds.map((r) => (
            <li key={r.id} className={styles.item}>
              <span className={styles.grow}>
                <strong>{r.title}</strong>
                <span className={styles.meta}>
                  {plural(r.options, 'Spiel', 'Spiele')}, {plural(r.ballots, 'Stimmzettel', 'Stimmzettel')}
                </span>
              </span>
              <span className={r.status === 'open' ? styles.statusOpen : styles.status}>{ROUND_STATUS_LABEL[r.status]}</span>
              <Link href={`/admin/abstimmungen/${r.id}`} className="button button-plain">
                Ansehen
              </Link>
            </li>
          ))}
        </ul>
      )}

      <h2 className={styles.heading}>Neue Abstimmung</h2>
      {games.length === 0 ? (
        <p className="empty">
          Lege zuerst <Link href="/admin/spiele">Spiele</Link> an.
        </p>
      ) : (
        <ActionForm action={addRound} className={`${styles.panel} ${styles.form}`}>
          <RoundFields games={games} />
          <SubmitButton>Als Entwurf anlegen</SubmitButton>
        </ActionForm>
      )}
    </>
  )
}
