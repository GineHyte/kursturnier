import type { Db } from './db/index.ts'
import { UserError } from './errors.ts'
import type { RoundInput } from './schemas.ts'

export type RoundStatus = 'draft' | 'open' | 'closed'
export type Round = { id: number; title: string; maxChoices: number; status: RoundStatus }
export type RoundOption = { gameId: number; title: string; description: string }

const ROUND_COLUMNS = 'id, title, max_choices AS maxChoices, status'

export function listRounds(db: Db): (Round & { options: number; ballots: number })[] {
  return db
    .prepare(
      `SELECT ${ROUND_COLUMNS},
         (SELECT COUNT(*) FROM round_options o WHERE o.round_id = rounds.id) AS options,
         (SELECT COUNT(*) FROM ballots b WHERE b.round_id = rounds.id) AS ballots
       FROM rounds ORDER BY id DESC`,
    )
    .all() as (Round & { options: number; ballots: number })[]
}

export function getRound(db: Db, id: number): Round | null {
  return (db.prepare(`SELECT ${ROUND_COLUMNS} FROM rounds WHERE id = ?`).get(id) as Round | undefined) ?? null
}

function mustGetRound(db: Db, id: number): Round {
  const round = getRound(db, id)
  if (!round) throw new UserError('Diese Abstimmung gibt es nicht.')
  return round
}

export function roundOptions(db: Db, roundId: number): RoundOption[] {
  return db
    .prepare(
      `SELECT g.id AS gameId, g.title, g.description FROM round_options o
       JOIN games g ON g.id = o.game_id WHERE o.round_id = ? ORDER BY g.title COLLATE NOCASE, g.id`,
    )
    .all(roundId) as RoundOption[]
}

/** Counts per option, most votes first. Ignores the status: public pages must use `publicRound`, which hides drafts. */
export function roundResults(db: Db, roundId: number): { ballots: number; options: (RoundOption & { votes: number })[] } {
  const counts = new Map(
    (
      db.prepare('SELECT game_id AS gameId, COUNT(*) AS votes FROM ballot_choices WHERE round_id = ? GROUP BY game_id').all(roundId) as {
        gameId: number
        votes: number
      }[]
    ).map((r) => [r.gameId, r.votes]),
  )
  const ballots = (db.prepare('SELECT COUNT(*) AS n FROM ballots WHERE round_id = ?').get(roundId) as { n: number }).n
  const options = roundOptions(db, roundId)
    .map((o) => ({ ...o, votes: counts.get(o.gameId) ?? 0 }))
    .sort((a, b) => b.votes - a.votes || a.title.localeCompare(b.title, 'de'))
  return { ballots, options }
}

function assertChoiceLimit(maxChoices: number, options: number) {
  if (options < 1) throw new UserError('Bitte mindestens ein Spiel wählen.')
  if (maxChoices < 1 || maxChoices > options) {
    throw new UserError(`Stimmen pro Person: erlaubt sind 1 bis ${options} (Anzahl der Spiele).`)
  }
}

function writeOptions(db: Db, roundId: number, gameIds: number[]) {
  db.prepare('DELETE FROM round_options WHERE round_id = ?').run(roundId)
  const insert = db.prepare('INSERT INTO round_options (round_id, game_id) VALUES (?, ?)')
  const exists = db.prepare('SELECT 1 FROM games WHERE id = ?')
  for (const gameId of gameIds) {
    if (!exists.get(gameId)) throw new UserError('Ein gewähltes Spiel gibt es nicht mehr. Lade die Seite neu.')
    insert.run(roundId, gameId)
  }
}

export function createRound(db: Db, input: RoundInput): number {
  const gameIds = [...new Set(input.gameIds)]
  assertChoiceLimit(input.maxChoices, gameIds.length)
  return db
    .transaction(() => {
      const result = db
        .prepare('INSERT INTO rounds (title, max_choices, created_at) VALUES (?, ?, ?)')
        .run(input.title, input.maxChoices, new Date().toISOString())
      const id = Number(result.lastInsertRowid)
      writeOptions(db, id, gameIds)
      return id
    })
    .immediate()
}

export function updateDraft(db: Db, id: number, input: RoundInput): void {
  const gameIds = [...new Set(input.gameIds)]
  assertChoiceLimit(input.maxChoices, gameIds.length)
  db.transaction(() => {
    if (mustGetRound(db, id).status !== 'draft') {
      throw new UserError('Spiele und Stimmenzahl kann man nur im Entwurf ändern.')
    }
    db.prepare('UPDATE rounds SET title = ?, max_choices = ? WHERE id = ?').run(input.title, input.maxChoices, id)
    writeOptions(db, id, gameIds)
  }).immediate()
}

/** Any status. Options and ballots go with it (FK cascade); games stay as they are. */
export function deleteRound(db: Db, id: number): void {
  if (db.prepare('DELETE FROM rounds WHERE id = ?').run(id).changes === 0) {
    throw new UserError('Diese Abstimmung gibt es nicht.')
  }
}

/** draft -> open, or closed -> open (reopen). Only one round can be open. */
export function openRound(db: Db, id: number): void {
  db.transaction(() => {
    const round = mustGetRound(db, id)
    if (round.status === 'open') throw new UserError('Diese Abstimmung ist schon offen.')
    if (db.prepare("SELECT 1 FROM rounds WHERE status = 'open'").get()) {
      throw new UserError('Es ist schon eine andere Abstimmung offen. Schließe sie zuerst.')
    }
    assertChoiceLimit(round.maxChoices, roundOptions(db, id).length)
    db.prepare("UPDATE rounds SET status = 'open', closed_at = NULL WHERE id = ?").run(id)
  }).immediate()
}

export function closeRound(db: Db, id: number): void {
  const result = db
    .prepare("UPDATE rounds SET status = 'closed', closed_at = ? WHERE id = ? AND status = 'open'")
    .run(new Date().toISOString(), id)
  if (result.changes === 0) throw new UserError('Diese Abstimmung ist nicht offen.')
}

/** Admin marks winners by hand; nothing is selected automatically. */
export function selectWinners(db: Db, roundId: number, gameIds: number[]): void {
  if (gameIds.length === 0) throw new UserError('Bitte mindestens ein Spiel ankreuzen.')
  db.transaction(() => {
    if (mustGetRound(db, roundId).status !== 'closed') {
      throw new UserError('Gewinner kann man erst nach dem Schließen markieren.')
    }
    const options = new Set(roundOptions(db, roundId).map((o) => o.gameId))
    const update = db.prepare("UPDATE games SET status = 'selected' WHERE id = ?")
    for (const gameId of gameIds) {
      if (!options.has(gameId)) throw new UserError('Dieses Spiel gehört nicht zu dieser Abstimmung.')
      update.run(gameId)
    }
  }).immediate()
}

/** Creates or replaces this voter's ballot. All checks happen inside one write transaction. */
export function submitBallot(db: Db, roundId: number, voterHash: string, gameIds: number[]): void {
  db.transaction(() => {
    const round = getRound(db, roundId)
    if (!round || round.status !== 'open') throw new UserError('Die Abstimmung ist schon geschlossen.')
    if (gameIds.length < 1) throw new UserError('Wähle mindestens ein Spiel.')
    if (new Set(gameIds).size !== gameIds.length) throw new UserError('Jedes Spiel kann man nur einmal wählen.')
    if (gameIds.length > round.maxChoices) throw new UserError(`Du kannst höchstens ${round.maxChoices} Spiele wählen.`)
    const options = new Set(roundOptions(db, roundId).map((o) => o.gameId))
    if (gameIds.some((id) => !options.has(id))) {
      throw new UserError('Ein Spiel gehört nicht zu dieser Abstimmung. Lade die Seite neu.')
    }

    const { id } = db
      .prepare(
        `INSERT INTO ballots (round_id, voter_hash, updated_at) VALUES (?, ?, ?)
         ON CONFLICT (round_id, voter_hash) DO UPDATE SET updated_at = excluded.updated_at
         RETURNING id`,
      )
      .get(roundId, voterHash, new Date().toISOString()) as { id: number }
    db.prepare('DELETE FROM ballot_choices WHERE ballot_id = ?').run(id)
    const insert = db.prepare('INSERT INTO ballot_choices (ballot_id, round_id, game_id) VALUES (?, ?, ?)')
    for (const gameId of gameIds) insert.run(id, roundId, gameId)
  }).immediate()
}

export type PublicRound = {
  round: Round
  options: (RoundOption & { votes: number })[]
  ballots: number
  myChoices: number[]
}

/** What everyone may see of an open or closed round, with or without having voted. Drafts do not exist here. */
export function publicRound(db: Db, id: number, voterHash: string | null): PublicRound | null {
  const round = getRound(db, id)
  if (!round || round.status === 'draft') return null

  const myChoices = voterHash
    ? (
        db
          .prepare(
            `SELECT c.game_id AS gameId FROM ballot_choices c
             JOIN ballots b ON b.id = c.ballot_id WHERE b.round_id = ? AND b.voter_hash = ?`,
          )
          .all(round.id, voterHash) as { gameId: number }[]
      ).map((r) => r.gameId)
    : []

  return { round, ...roundResults(db, round.id), myChoices }
}

/** The open round, otherwise the last closed one. */
export function currentRound(db: Db, voterHash: string | null): PublicRound | null {
  const row = db
    .prepare(
      `SELECT id FROM rounds WHERE status IN ('open', 'closed')
       ORDER BY status = 'open' DESC, closed_at DESC, id DESC LIMIT 1`,
    )
    .get() as { id: number } | undefined
  return row ? publicRound(db, row.id, voterHash) : null
}

export type ClosedRound = { id: number; title: string; closedAt: string; ballots: number }

/** Newest closed first. */
export function listClosedRounds(db: Db): ClosedRound[] {
  return db
    .prepare(
      `SELECT id, title, closed_at AS closedAt,
         (SELECT COUNT(*) FROM ballots b WHERE b.round_id = rounds.id) AS ballots
       FROM rounds WHERE status = 'closed' ORDER BY closed_at DESC, id DESC`,
    )
    .all() as ClosedRound[]
}
