import type { Db } from './db/index.ts'
import { UserError } from './errors.ts'
import type { CourseInput } from './schemas.ts'

export type Course = { id: number; name: string; color: string }

export function listCourses(db: Db): Course[] {
  const courses = db.prepare('SELECT id, name, color FROM courses').all() as Course[]
  // Sorted here because SQLite would put "T10" before "T2".
  return courses.sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }))
}

function assertNameFree(db: Db, name: string, exceptId = 0) {
  const taken = db.prepare('SELECT 1 FROM courses WHERE name = ? COLLATE NOCASE AND id <> ?').get(name, exceptId)
  if (taken) throw new UserError(`Einen Kurs mit dem Namen „${name}“ gibt es schon.`)
}

export function createCourse(db: Db, input: CourseInput): number {
  assertNameFree(db, input.name)
  const result = db
    .prepare('INSERT INTO courses (name, color, created_at) VALUES (?, ?, ?)')
    .run(input.name, input.color, new Date().toISOString())
  return Number(result.lastInsertRowid)
}

export function updateCourse(db: Db, id: number, input: CourseInput): void {
  assertNameFree(db, input.name, id)
  const result = db
    .prepare('UPDATE courses SET name = ?, color = ? WHERE id = ?')
    .run(input.name, input.color, id)
  if (result.changes === 0) throw new UserError('Diesen Kurs gibt es nicht mehr.')
}

export function deleteCourse(db: Db, id: number): void {
  db.transaction(() => {
    if (db.prepare('SELECT 1 FROM point_entries WHERE course_id = ?').get(id)) {
      throw new UserError('Dieser Kurs hat noch Punkte-Einträge und kann nicht gelöscht werden. Lösche zuerst die Einträge.')
    }
    db.prepare('DELETE FROM courses WHERE id = ?').run(id)
  }).immediate()
}
