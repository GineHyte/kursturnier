'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { CheckIcon } from '../../components/Icons.tsx'
import { RoundStanding } from '../../components/RoundStanding.tsx'
import { useSubmit } from '../../components/useSubmit.ts'
import { plural } from '../../lib/format.ts'
import type { PublicRound } from '../../lib/rounds.ts'
import { submitVote } from './actions.ts'
import styles from './vote.module.css'

export function VoteForm({ view }: { view: PublicRound }) {
  const { round, options, myChoices } = view
  const { state, pending, formProps } = useSubmit(submitVote)
  const [selected, setSelected] = useState<number[]>(myChoices)
  const [editing, setEditing] = useState(false)
  const [search, setSearch] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => setReady(true), [])
  useEffect(() => {
    if (state.ok) setEditing(false)
  }, [state])

  const open = round.status === 'open'
  const voted = myChoices.length > 0
  const showForm = open && (!voted || editing)
  const max = round.maxChoices
  const full = selected.length >= max
  const query = search.trim().toLocaleLowerCase('de')

  // The form lists games by title, not by standing.
  const choices = [...options].sort((a, b) => a.title.localeCompare(b.title, 'de'))

  function toggle(id: number) {
    setSelected((list) => (list.includes(id) ? list.filter((x) => x !== id) : list.length < max ? [...list, id] : list))
  }

  if (!showForm) {
    return (
      <section aria-labelledby="runde">
        <h2 id="runde" className={styles.title}>
          {round.title}
        </h2>
        <RoundStanding view={view}>
          <p className={state.ok ? 'form-ok' : 'form-error'} role="status">
            {state.message}
          </p>
        </RoundStanding>
        {open && (
          <button
            type="button"
            className="button button-primary"
            onClick={() => {
              setSelected(myChoices)
              setEditing(true)
            }}
          >
            Stimme ändern
          </button>
        )}
      </section>
    )
  }

  return (
    <form {...formProps} aria-labelledby="runde">
      <h2 id="runde" className={styles.title}>
        {round.title}
      </h2>
      <div className={styles.intro}>
        <p className="lead">Wählt eure Lieblingsspiele. Du kannst bis zu {plural(max, 'Spiel', 'Spiele')} wählen.</p>
        <Link href={`/abstimmung/${round.id}`} className="button button-plain">
          Zwischenstand ansehen
        </Link>
      </div>
      <input type="hidden" name="roundId" value={round.id} />

      {options.length > 12 && (
        <label className={`field ${styles.search}`}>
          <span>Spiel suchen</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          />
        </label>
      )}

      <fieldset>
        <legend className="sr-only">Spiele</legend>
        <ul className={styles.options}>
          {choices.map((o) => {
            const checked = selected.includes(o.gameId)
            const hidden = query !== '' && !`${o.title} ${o.description}`.toLocaleLowerCase('de').includes(query)
            return (
              <li key={o.gameId} hidden={hidden}>
                <label className={styles.row}>
                  <input
                    type="checkbox"
                    name="gameIds"
                    value={o.gameId}
                    checked={checked}
                    disabled={!checked && full}
                    onChange={() => toggle(o.gameId)}
                  />
                  <span className={styles.box}>
                    <CheckIcon />
                  </span>
                  <span>
                    <span className={styles.gameTitle}>{o.title}</span>
                    {o.description && <span className={styles.description}>{o.description}</span>}
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      </fieldset>
      {query !== '' && options.every((o) => !`${o.title} ${o.description}`.toLocaleLowerCase('de').includes(query)) && (
        <p className="empty">Kein Spiel gefunden. Versuch ein anderes Wort.</p>
      )}

      <div className={styles.bar}>
        <div aria-live="polite">
          <p className={styles.count}>
            {selected.length} von {max} gewählt
          </p>
          {full && max < options.length && <p className={styles.hint}>Mehr geht nicht. Entferne ein Spiel, um zu tauschen.</p>}
          {state.message && !state.ok && <p className="form-error">{state.message}</p>}
        </div>
        <div className={styles.barButtons}>
          {editing && (
            <button type="button" className="button button-plain" onClick={() => setEditing(false)}>
              Abbrechen
            </button>
          )}
          <button type="submit" className="button button-primary" disabled={pending || (ready && selected.length === 0)}>
            {pending ? 'Speichert …' : 'Stimme abgeben'}
          </button>
        </div>
      </div>
    </form>
  )
}
