import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createCourse } from '../src/lib/courses.ts'
import { openDatabase, type Db } from '../src/lib/db/index.ts'
import { createGame } from '../src/lib/games.ts'

export function tempDb(): { db: Db; path: string; cleanup: () => void } {
  const dir = mkdtempSync(join(tmpdir(), 'kursturnier-'))
  const path = join(dir, 'test.db')
  const db = openDatabase(path)
  return {
    db,
    path,
    cleanup() {
      db.close()
      rmSync(dir, { recursive: true, force: true })
    },
  }
}

export const course = (db: Db, label: string) => createCourse(db, { name: `Kurs ${label}`, label, color: 'gelb' })
export const games = (db: Db, n: number) =>
  Array.from({ length: n }, (_, i) => createGame(db, { title: `Spiel ${i + 1}`, description: '', status: 'idea' }))
