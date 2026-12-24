import type { Metadata } from 'next'
import Link from 'next/link'
import { ActionForm, FieldError, SubmitButton } from '../../../../components/ActionForm.tsx'
import { Confirm } from '../../../../components/Confirm.tsx'
import { requireAdmin } from '../../../../lib/auth.ts'
import { getDb } from '../../../../lib/db/index.ts'
import { GAME_STATUS_LABEL, plural } from '../../../../lib/format.ts'
import { listGames, type Game, type GameStatus } from '../../../../lib/games.ts'
import { addGame, addGamesBulk, editGame, removeGame } from '../../actions.ts'
import styles from '../../admin.module.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Spiele verwalten' }

const STATUSES = Object.keys(GAME_STATUS_LABEL) as GameStatus[]

function GameFields({ game }: { game?: Game }) {
  return (
    <>
      <label className="field">
        <span>Titel</span>
        <input name="title" required maxLength={80} defaultValue={game?.title} autoComplete="off" />
        <FieldError name="title" />
      </label>
      <label className="field">
        <span>Kurze Beschreibung (freiwillig)</span>
        <textarea name="description" maxLength={240} rows={2} defaultValue={game?.description} />
        <FieldError name="description" />
      </label>
      <label className="field">
        <span>Status</span>
        <select name="status" defaultValue={game?.status ?? 'idea'}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {GAME_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </label>
    </>
  )
}

export default async function GamesPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireAdmin()
  const { q = '', status = '' } = await searchParams
  const all = listGames(getDb())
  const query = String(q).trim().toLocaleLowerCase('de')
  const games = all.filter(
    (g) => (!status || g.status === status) && (!query || `${g.title} ${g.description}`.toLocaleLowerCase('de').includes(query)),
  )

  return (
    <>
      <h1 className={styles.title}>Spiele</h1>

      <div className={styles.columns}>
        <section aria-labelledby="neu">
          <h2 id="neu" className={styles.heading}>
            Neues Spiel
          </h2>
          <ActionForm action={addGame} className={`${styles.panel} ${styles.form}`} resetOnSuccess>
            <GameFields />
            <SubmitButton>Spiel anlegen</SubmitButton>
          </ActionForm>
        </section>
        <section aria-labelledby="viele">
          <h2 id="viele" className={styles.heading}>
            Viele auf einmal
          </h2>
          <ActionForm action={addGamesBulk} className={`${styles.panel} ${styles.form}`} resetOnSuccess>
            <label className="field">
              <span>Ein Spiel pro Zeile</span>
              <textarea name="lines" rows={8} required />
            </label>
            <SubmitButton>Alle anlegen</SubmitButton>
          </ActionForm>
        </section>
      </div>

      <h2 className={styles.heading}>Katalog: {plural(all.length, 'Spiel', 'Spiele')}</h2>
      <form className={styles.filter} role="search">
        <label className="field">
          <span>Suchen</span>
          <input type="search" name="q" defaultValue={q} />
        </label>
        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={status}>
            <option value="">Alle</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {GAME_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="button button-plain">
          Filtern
        </button>
        {(q || status) && <Link href="/admin/spiele">Filter löschen</Link>}
      </form>

      {games.length === 0 ? (
        <p className="empty">{all.length === 0 ? 'Noch keine Spiele.' : 'Kein Spiel passt zum Filter.'}</p>
      ) : (
        <ul className={styles.rows}>
          {games.map((game) => (
            <li key={game.id} className={styles.item}>
              <span className={styles.grow}>
                <strong>{game.title}</strong>
                <span className={styles.meta}>
                  {GAME_STATUS_LABEL[game.status]}
                  {game.description ? `, ${game.description}` : ''}
                </span>
              </span>
              <details className={styles.edit}>
                <summary className="button button-plain">Bearbeiten</summary>
                <ActionForm action={editGame} className={styles.form}>
                  <input type="hidden" name="id" value={game.id} />
                  <GameFields game={game} />
                  <SubmitButton>Speichern</SubmitButton>
                </ActionForm>
              </details>
              <Confirm
                action={removeGame}
                id={game.id}
                label="Löschen"
                question={`„${game.title}“ wirklich löschen?`}
                confirmLabel="Ja, löschen"
              />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
