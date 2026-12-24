import type { Db } from './db/index.ts'
import { UserError } from './errors.ts'
import type { CourseInput } from './schemas.ts'

export type Course = { id: number; name: string; label: string; color: string }

export function listCourses(db: Db): Course[] {
  return db.prepare('SELECT id, name, label, color FROM courses ORDER BY label COLLATE NOCASE').all() as Course[]
}

function assertLabelFree(db: Db, label: string, exceptId = 0) {
  const taken = db.prepare('SELECT 1 FROM courses WHERE label = ? COLLATE NOCASE AND id <> ?').get(label, exceptId)
  if (taken) throw new UserError(`Das Kürzel „${label}“ ist schon vergeben.`)
}

export function createCourse(db: Db, input: CourseInput): number {
  assertLabelFree(db, input.label)
  const result = db
    .prepare('INSERT INTO courses (name, label, color, created_at) VALUES (?, ?, ?, ?)')
    .run(input.name, input.label, input.color, new Date().toISOString())
  return Number(result.lastInsertRowid)
}

export function updateCourse(db: Db, id: number, input: CourseInput): void {
  assertLabelFree(db, input.label, id)
  const result = db
    .prepare('UPDATE courses SET name = ?, label = ?, color = ? WHERE id = ?')
    .run(input.name, input.label, input.color, id)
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
