import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { deleteCourse } from '../src/lib/courses.ts'
import { migrate } from '../src/lib/db/index.ts'
import { bulkAddGames, deleteGame, listGames } from '../src/lib/games.ts'
import { addEntry, deleteEntry, leaderboard, rank } from '../src/lib/points.ts'
import { createRound } from '../src/lib/rounds.ts'
import { pointSchema } from '../src/lib/schemas.ts'
import { course, games, tempDb } from './helpers.ts'

let t: ReturnType<typeof tempDb>
beforeEach(() => (t = tempDb()))
afterEach(() => t.cleanup())

describe('ranking', () => {
  it('lets equal totals share a rank (1, 2, 2, 4)', () => {
    const rows = rank([
      { label: 'T4', total: 10 },
      { label: 'T1', total: 120 },
      { label: 'T3', total: 60 },
      { label: 'T2', total: 60 },
    ])
    expect(rows.map((r) => [r.label, r.rank])).toEqual([['T1', 1], ['T2', 2], ['T3', 2], ['T4', 4]])
    expect(rows.map((r) => r.share)).toEqual([1, 0.5, 0.5, 10 / 120])
  })

  it('draws no strip for zero and negative totals', () => {
    expect(rank([{ label: 'A', total: 0 }, { label: 'B', total: -5 }]).map((r) => r.share)).toEqual([0, 0])
  })
})

describe('ledger', () => {
  it('sums entries, including negative ones, and follows deletions', () => {
    const a = course(t.db, 'A')
    course(t.db, 'B')
    addEntry(t.db, { courseId: a, amount: 10, reason: 'Sieg', gameId: null })
    const minus = addEntry(t.db, { courseId: a, amount: -3, reason: 'Foul', gameId: null })
    expect(leaderboard(t.db).map((c) => [c.label, c.total])).toEqual([['A', 7], ['B', 0]])
    deleteEntry(t.db, minus)
    expect(leaderboard(t.db)[0]!.total).toBe(10)
  })

  it('rejects zero and fractions', () => {
    for (const amount of ['0', '1.5', 'abc', '']) {
      expect(pointSchema.safeParse({ courseId: '1', amount, reason: 'x', gameId: '' }).success).toBe(false)
    }
    expect(pointSchema.parse({ courseId: '1', amount: '+5', reason: ' x ', gameId: '' })).toEqual({ courseId: 1, amount: 5, reason: 'x', gameId: null })
  })

  it('refuses to delete a course or game that is still in use', () => {
    const a = course(t.db, 'A')
    const [used, inRound, free] = games(t.db, 3) as [number, number, number]
    addEntry(t.db, { courseId: a, amount: 1, reason: 'x', gameId: used })
    createRound(t.db, { title: 'R', maxChoices: 1, gameIds: [inRound] })
    expect(() => deleteCourse(t.db, a)).toThrow(/Punkte-Einträge/)
    expect(() => deleteGame(t.db, used)).toThrow(/Punkte-Einträgen/)
    expect(() => deleteGame(t.db, inRound)).toThrow(/Abstimmung/)
    expect(() => deleteGame(t.db, free)).not.toThrow()
  })

  it('bulk adds one game per line and skips duplicates', () => {
    expect(bulkAddGames(t.db, 'Völkerball\r\n\n  Tauziehen \nVÖLKERBALL\n')).toEqual({ added: 2, skipped: 1 })
    expect(listGames(t.db)).toHaveLength(2)
  })

  it('runs migrations only once', () => {
    expect(() => migrate(t.db)).not.toThrow()
    expect(t.db.pragma('user_version', { simple: true })).toBe(1)
    expect(t.db.pragma('journal_mode', { simple: true })).toBe('wal')
    expect(t.db.pragma('foreign_keys', { simple: true })).toBe(1)
  })
})
