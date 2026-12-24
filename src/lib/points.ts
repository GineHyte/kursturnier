import type { Db } from './db/index.ts'
import { UserError } from './errors.ts'
import type { PointInput } from './schemas.ts'

export type Standing = { id: number; name: string; label: string; color: string; total: number; rank: number; share: number }

export type PointEntry = {
  id: number
  amount: number
  reason: string
  createdAt: string
  courseLabel: string
  courseName: string
  courseColor: string
  gameTitle: string | null
}

/** Equal totals share a rank (1, 2, 2, 4). `share` is the strip length relative to the leader, 0..1. */
export function rank<T extends { total: number; label: string }>(rows: T[]): (T & { rank: number; share: number })[] {
  const sorted = [...rows].sort((a, b) => b.total - a.total || a.label.localeCompare(b.label, 'de', { numeric: true }))
  const leader = sorted[0]?.total ?? 0
  let current = 0
  return sorted.map((row, i) => {
    if (i === 0 || row.total !== sorted[i - 1]!.total) current = i + 1
    return { ...row, rank: current, share: row.total > 0 && leader > 0 ? row.total / leader : 0 }
  })
}

export function leaderboard(db: Db): Standing[] {
  const rows = db
    .prepare(
      `SELECT c.id, c.name, c.label, c.color, COALESCE(SUM(p.amount), 0) AS total
       FROM courses c LEFT JOIN point_entries p ON p.course_id = c.id
       GROUP BY c.id`,
    )
    .all() as Omit<Standing, 'rank' | 'share'>[]
  return rank(rows)
}

export function latestEntries(db: Db, limit: number): PointEntry[] {
  return db
    .prepare(
      `SELECT p.id, p.amount, p.reason, p.created_at AS createdAt,
              c.label AS courseLabel, c.name AS courseName, c.color AS courseColor, g.title AS gameTitle
       FROM point_entries p
       JOIN courses c ON c.id = p.course_id
       LEFT JOIN games g ON g.id = p.game_id
       ORDER BY p.created_at DESC, p.id DESC LIMIT ?`,
    )
    .all(limit) as PointEntry[]
}

export function addEntry(db: Db, input: PointInput, now = new Date()): number {
  return db
    .transaction(() => {
      if (!db.prepare('SELECT 1 FROM courses WHERE id = ?').get(input.courseId)) {
        throw new UserError('Diesen Kurs gibt es nicht mehr.')
      }
      if (input.gameId !== null && !db.prepare('SELECT 1 FROM games WHERE id = ?').get(input.gameId)) {
        throw new UserError('Dieses Spiel gibt es nicht mehr.')
      }
      const result = db
        .prepare('INSERT INTO point_entries (course_id, amount, reason, game_id, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(input.courseId, input.amount, input.reason, input.gameId, now.toISOString())
      return Number(result.lastInsertRowid)
    })
    .immediate()
}

export function deleteEntry(db: Db, id: number): void {
  db.prepare('DELETE FROM point_entries WHERE id = ?').run(id)
}
