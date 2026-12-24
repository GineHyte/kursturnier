import type { CSSProperties } from 'react'
import { AutoRefresh } from '../components/AutoRefresh.tsx'
import { getDb } from '../lib/db/index.ts'
import { formatDate, formatNumber, formatSigned, plural } from '../lib/format.ts'
import { colorHex } from '../lib/palette.ts'
import { latestEntries, leaderboard } from '../lib/points.ts'
import styles from './page.module.css'

export const dynamic = 'force-dynamic'

export default function RankingPage() {
  const db = getDb()
  const standings = leaderboard(db)
  const entries = latestEntries(db, 10)

  return (
    <>
      <AutoRefresh />
      <section className={styles.ranking} aria-labelledby="titel">
        <div className={styles.head}>
          <h1 id="titel">Rangliste</h1>
          <p className="lead">So stehen die Kurse im Turnier.</p>
        </div>
        {standings.length === 0 ? (
          <div className="page">
            <p className="empty">Hier stehen bald eure Kurse. Das Turnier hat noch nicht angefangen.</p>
          </div>
        ) : (
          <ol className={styles.lanes}>
            {standings.map((course, i) => (
              <li
                key={course.id}
                className={styles.lane}
                style={{ '--paint-color': colorHex(course.color), '--share': course.share, '--delay': `${Math.min(i * 50, 200)}ms` } as CSSProperties}
              >
                <span className="sr-only">
                  {course.rank}. Platz, {course.label} ({course.name}), {plural(course.total, 'Punkt', 'Punkte')}
                </span>
                <span className={styles.rank} aria-hidden="true">
                  {course.rank}.
                </span>
                <span className={styles.label} aria-hidden="true">
                  {course.label}
                </span>
                <span className={styles.track} aria-hidden="true">
                  <span className={styles.name}>{course.name}</span>
                  <span className={styles.stripArea}>{course.share > 0 && <span className={styles.strip} />}</span>
                </span>
                <span className={styles.points} aria-hidden="true">
                  {formatNumber(course.total)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="page" aria-labelledby="letzte">
        <h2 id="letzte">Neueste Punkte</h2>
        {entries.length === 0 ? (
          <p className="empty">Noch keine Punkte vergeben.</p>
        ) : (
          <ul className={styles.entries}>
            {entries.map((entry) => (
              <li key={entry.id}>
                <span className={styles.entryCourse} style={{ background: colorHex(entry.courseColor) }} title={entry.courseName}>
                  {entry.courseLabel}
                </span>
                <span className={styles.amount}>
                  {formatSigned(entry.amount)}
                  <span className="sr-only"> Punkte</span>
                </span>
                <span className={styles.reason}>
                  {entry.reason}
                  {entry.gameTitle && <span className={styles.game}> ({entry.gameTitle})</span>}
                </span>
                <time dateTime={entry.createdAt}>{formatDate(entry.createdAt)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
