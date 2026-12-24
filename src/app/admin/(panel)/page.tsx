import type { Metadata } from 'next'
import Link from 'next/link'
import { Confirm } from '../../../components/Confirm.tsx'
import { requireAdmin } from '../../../lib/auth.ts'
import { listCourses } from '../../../lib/courses.ts'
import { getDb } from '../../../lib/db/index.ts'
import { formatDate, formatSigned } from '../../../lib/format.ts'
import { listGames } from '../../../lib/games.ts'
import { colorHex } from '../../../lib/palette.ts'
import { latestEntries } from '../../../lib/points.ts'
import { removeEntry } from '../actions.ts'
import styles from '../admin.module.css'
import { PointForm } from './PointForm.tsx'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Punkte vergeben' }

export default async function PointsPage({ searchParams }: { searchParams: Promise<{ alle?: string }> }) {
  await requireAdmin()
  const all = (await searchParams).alle === '1'
  const db = getDb()
  const courses = listCourses(db)
  const entries = latestEntries(db, all ? 100000 : 30)
  const reasons = [...new Set(entries.map((e) => e.reason))].slice(0, 15)

  return (
    <>
      <h1 className={styles.title}>Punkte</h1>
      {courses.length === 0 ? (
        <p className="empty">
          Lege zuerst einen <Link href="/admin/kurse">Kurs</Link> an.
        </p>
      ) : (
        <PointForm courses={courses} games={listGames(db).map(({ id, title }) => ({ id, title }))} reasons={reasons} />
      )}

      <h2 className={styles.heading}>Einträge</h2>
      {entries.length === 0 ? (
        <p className="empty">Noch keine Einträge.</p>
      ) : (
        <ul className={styles.rows}>
          {entries.map((e) => (
            <li key={e.id} className={styles.entry}>
              <span className={styles.chip} style={{ background: colorHex(e.courseColor) }}>
                {e.courseLabel}
              </span>
              <strong className={styles.number}>{formatSigned(e.amount)}</strong>
              <span className={styles.grow}>
                {e.reason}
                <span className={styles.meta}>
                  {formatDate(e.createdAt)}
                  {e.gameTitle ? `, ${e.gameTitle}` : ''}
                </span>
              </span>
              <Confirm
                action={removeEntry}
                id={e.id}
                label="Löschen"
                question={`Eintrag ${formatSigned(e.amount)} für ${e.courseLabel} wirklich löschen?`}
                confirmLabel="Ja, löschen"
              />
            </li>
          ))}
        </ul>
      )}
      {!all && entries.length === 30 && (
        <p className={styles.more}>
          <Link href="/admin?alle=1">Alle Einträge zeigen</Link>
        </p>
      )}
    </>
  )
}
