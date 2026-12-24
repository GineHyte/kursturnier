import type { CSSProperties, ReactNode } from 'react'
import { plural } from '../lib/format.ts'
import type { PublicRound } from '../lib/rounds.ts'
import { CheckIcon } from './Icons.tsx'
import styles from './RoundStanding.module.css'

/** Status sentence and result strips of an open or closed round. `children` go between the two. */
export function RoundStanding({ view, children }: { view: PublicRound; children?: ReactNode }) {
  const { round, options, myChoices, ballots } = view
  const top = Math.max(1, ...options.map((o) => o.votes))

  return (
    <>
      <p className="lead">
        {round.status === 'open' ? 'Zwischenstand. Die Abstimmung läuft noch.' : 'Die Abstimmung ist geschlossen. Das ist das Ergebnis.'}{' '}
        {plural(ballots, 'Person hat', 'Personen haben')} abgestimmt.
      </p>
      {children}
      <ul className={styles.results}>
        {options.map((o) => {
          const mine = myChoices.includes(o.gameId)
          return (
            <li key={o.gameId} className={mine ? styles.mine : undefined}>
              <span className={styles.head}>
                <span className={styles.gameTitle}>{o.title}</span>
                <span className={styles.votes}>{plural(o.votes, 'Stimme', 'Stimmen')}</span>
              </span>
              {mine && (
                <span className={styles.mineNote}>
                  <CheckIcon /> Deine Wahl
                </span>
              )}
              <span className={styles.strip} style={{ '--share': o.votes / top } as CSSProperties} aria-hidden="true" />
            </li>
          )
        })}
      </ul>
    </>
  )
}
