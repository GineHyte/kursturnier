import type { Db } from './db/index.ts'
import { UserError } from './errors.ts'
import type { GameInput } from './schemas.ts'

export type GameStatus = 'idea' | 'selected' | 'played'
export type Game = { id: number; title: string; description: string; status: GameStatus }

export function listGames(db: Db): Game[] {
  return db.prepare('SELECT id, title, description, status FROM games ORDER BY title COLLATE NOCASE, id').all() as Game[]
}

export function createGame(db: Db, input: GameInput): number {
  const result = db
    .prepare('INSERT INTO games (title, description, status, created_at) VALUES (?, ?, ?, ?)')
    .run(input.title, input.description, input.status, new Date().toISOString())
  return Number(result.lastInsertRowid)
}

/** One game per line. Empty lines and titles that already exist are skipped. */
export function bulkAddGames(db: Db, text: string): { added: number; skipped: number } {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  if (lines.length === 0) throw new UserError('Bitte mindestens eine Zeile eingeben.')
  if (lines.length > 500) throw new UserError('Höchstens 500 Zeilen auf einmal.')
  const tooLong = lines.find((l) => l.length > 80)
  if (tooLong) throw new UserError(`Titel zu lang (höchstens 80 Zeichen): „${tooLong.slice(0, 40)}…“`)

  return db
    .transaction(() => {
      // JavaScript lower-casing so that umlauts count as equal too.
      const known = new Set(listGames(db).map((g) => g.title.toLocaleLowerCase('de')))
      let added = 0
      for (const title of lines) {
        const key = title.toLocaleLowerCase('de')
        if (known.has(key)) continue
        known.add(key)
        createGame(db, { title, description: '', status: 'idea' })
        added++
      }
      return { added, skipped: lines.length - added }
    })
    .immediate()
}

export function updateGame(db: Db, id: number, input: GameInput): void {
  const result = db
    .prepare('UPDATE games SET title = ?, description = ?, status = ? WHERE id = ?')
    .run(input.title, input.description, input.status, id)
  if (result.changes === 0) throw new UserError('Dieses Spiel gibt es nicht mehr.')
}

export function deleteGame(db: Db, id: number): void {
  db.transaction(() => {
    if (db.prepare('SELECT 1 FROM point_entries WHERE game_id = ?').get(id)) {
      throw new UserError('Dieses Spiel steht in Punkte-Einträgen und kann nicht gelöscht werden.')
    }
    if (db.prepare('SELECT 1 FROM round_options WHERE game_id = ?').get(id)) {
      throw new UserError('Dieses Spiel gehört zu einer Abstimmung und kann nicht gelöscht werden.')
    }
    db.prepare('DELETE FROM games WHERE id = ?').run(id)
  }).immediate()
}
