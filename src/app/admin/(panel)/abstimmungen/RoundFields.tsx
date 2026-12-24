'use client'

import { useState } from 'react'
import { FieldError } from '../../../../components/ActionForm.tsx'
import { GAME_STATUS_LABEL, plural } from '../../../../lib/format.ts'
import type { Game } from '../../../../lib/games.ts'
import styles from '../../admin.module.css'

export function RoundFields(props: { games: Game[]; title?: string; maxChoices?: number; selected?: number[] }) {
  const [title, setTitle] = useState(props.title ?? '')
  const [max, setMax] = useState(String(props.maxChoices ?? 3))
  const [selected, setSelected] = useState(new Set(props.selected ?? []))
  const [search, setSearch] = useState('')
  const query = search.trim().toLocaleLowerCase('de')

  return (
    <>
      <label className="field">
        <span>Titel der Abstimmung</span>
        <input name="title" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
        <FieldError name="title" />
      </label>
      <label className="field">
        <span>Stimmen pro Person (höchstens so viele Spiele)</span>
        <input name="maxChoices" type="number" min={1} required value={max} onChange={(e) => setMax(e.target.value)} />
        <FieldError name="maxChoices" />
      </label>
      <fieldset>
        <legend>Spiele: {plural(selected.size, 'gewählt', 'gewählt')}</legend>
        <input
          type="search"
          aria-label="Spiele suchen"
          placeholder="Spiele suchen"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
        />
        <ul className={styles.picker}>
          {props.games.map((g) => (
            <li key={g.id} hidden={query !== '' && !g.title.toLocaleLowerCase('de').includes(query)}>
              <label>
                <input
                  type="checkbox"
                  name="gameIds"
                  value={g.id}
                  checked={selected.has(g.id)}
                  onChange={(e) => {
                    const next = new Set(selected)
                    if (e.target.checked) next.add(g.id)
                    else next.delete(g.id)
                    setSelected(next)
                  }}
                />
                <span className={styles.grow}>{g.title}</span>
                <span className={styles.meta}>{GAME_STATUS_LABEL[g.status]}</span>
              </label>
            </li>
          ))}
        </ul>
        <FieldError name="gameIds" />
      </fieldset>
    </>
  )
}
