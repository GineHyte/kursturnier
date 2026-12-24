import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm, SubmitButton } from '../../../../../components/ActionForm.tsx'
import { AutoRefresh } from '../../../../../components/AutoRefresh.tsx'
import { Confirm } from '../../../../../components/Confirm.tsx'
import { requireAdmin } from '../../../../../lib/auth.ts'
import { getDb } from '../../../../../lib/db/index.ts'
import { GAME_STATUS_LABEL, ROUND_STATUS_LABEL, plural } from '../../../../../lib/format.ts'
import { listGames } from '../../../../../lib/games.ts'
import { getRound, roundOptions, roundResults } from '../../../../../lib/rounds.ts'
import { editRound, markWinners, removeRound, startRound, stopRound } from '../../../actions.ts'
import styles from '../../../admin.module.css'
import { RoundFields } from '../RoundFields.tsx'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Abstimmung bearbeiten' }

export default async function RoundPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const id = Number((await params).id)
  const db = getDb()
  const round = Number.isInteger(id) ? getRound(db, id) : null
  if (!round) notFound()

  const games = listGames(db)
  const { ballots, options } = roundResults(db, round.id)
  const statusOf = new Map(games.map((g) => [g.id, g.status]))

  const results = (withCheckboxes: boolean) => (
    <ul className={styles.rows}>
      {options.map((o) => (
        <li key={o.gameId} className={styles.item}>
          <label className={styles.result}>
            {withCheckboxes && <input type="checkbox" name="gameIds" value={o.gameId} />}
            <span className={styles.grow}>
              <strong>{o.title}</strong>
              <span className={styles.meta}>{GAME_STATUS_LABEL[statusOf.get(o.gameId) ?? 'idea']}</span>
            </span>
            <span className={styles.number}>{plural(o.votes, 'Stimme', 'Stimmen')}</span>
          </label>
        </li>
      ))}
    </ul>
  )

  return (
    <>
      <p>
        <Link href="/admin/abstimmungen">Zurück zu allen Abstimmungen</Link>
      </p>
      <h1 className={styles.title}>{round.title}</h1>
      <p className={styles.summary}>
        <span className={round.status === 'open' ? styles.statusOpen : styles.status}>{ROUND_STATUS_LABEL[round.status]}</span>
        <span>
          {plural(round.maxChoices, 'Stimme', 'Stimmen')} pro Person, {plural(ballots, 'Stimmzettel', 'Stimmzettel')}
        </span>
      </p>

      {round.status === 'draft' && (
        <>
          <ActionForm action={editRound} className={`${styles.panel} ${styles.form}`}>
            <input type="hidden" name="id" value={round.id} />
            <RoundFields
              games={games}
              title={round.title}
              maxChoices={round.maxChoices}
              selected={roundOptions(db, round.id).map((o) => o.gameId)}
            />
            <SubmitButton variant="plain">Entwurf speichern</SubmitButton>
          </ActionForm>
          <h2 className={styles.heading}>Starten</h2>
          <p className="lead">Speichere zuerst deine Änderungen. Danach kann man die Spiele nicht mehr ändern.</p>
          <ActionForm action={startRound}>
            <input type="hidden" name="id" value={round.id} />
            <SubmitButton>Abstimmung öffnen</SubmitButton>
          </ActionForm>
        </>
      )}

      {round.status === 'open' && (
        <>
          <AutoRefresh seconds={10} />
          <h2 className={styles.heading}>Zwischenstand</h2>
          {results(false)}
          <Confirm
            action={stopRound}
            id={round.id}
            label="Abstimmung schließen"
            question="Wirklich schließen? Dann kann niemand mehr abstimmen."
            confirmLabel="Ja, schließen"
          />
        </>
      )}

      {round.status === 'closed' && (
        <>
          <h2 className={styles.heading}>Ergebnis</h2>
          <p className="lead">Kreuze die Gewinner an. Nichts wird automatisch ausgewählt.</p>
          <ActionForm action={markWinners}>
            <input type="hidden" name="id" value={round.id} />
            {results(true)}
            <SubmitButton>Als „Ausgewählt“ markieren</SubmitButton>
          </ActionForm>
          <h2 className={styles.heading}>Wieder öffnen</h2>
          <p className="lead">Alle abgegebenen Stimmen bleiben erhalten.</p>
          <ActionForm action={startRound}>
            <input type="hidden" name="id" value={round.id} />
            <SubmitButton variant="plain">Wieder öffnen</SubmitButton>
          </ActionForm>
        </>
      )}

      <div className={styles.danger}>
        <Confirm
          action={removeRound}
          id={round.id}
          label={round.status === 'draft' ? 'Entwurf löschen' : 'Abstimmung löschen'}
          question={
            round.status === 'draft'
              ? 'Diesen Entwurf wirklich löschen?'
              : `„${round.title}“ mit ${plural(ballots, 'Stimmzettel', 'Stimmzetteln')} endgültig löschen? Das kann man nicht rückgängig machen.`
          }
          confirmLabel="Ja, löschen"
        />
      </div>
    </>
  )
}
