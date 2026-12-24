import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { listGames } from '../src/lib/games.ts'
import {
  closeRound, createRound, currentRound, deleteRound, listClosedRounds, openRound, publicRound, roundResults, selectWinners,
  submitBallot, updateDraft,
} from '../src/lib/rounds.ts'
import { games, tempDb } from './helpers.ts'

let t: ReturnType<typeof tempDb>
let ids: number[]
let round: number
beforeEach(() => {
  t = tempDb()
  ids = games(t.db, 4)
  round = createRound(t.db, { title: 'Runde', maxChoices: 2, gameIds: ids.slice(0, 3) })
})
afterEach(() => t.cleanup())

const votes = () => Object.fromEntries(roundResults(t.db, round).options.map((o) => [o.gameId, o.votes]))

describe('ballot rules', () => {
  beforeEach(() => openRound(t.db, round))

  it('rejects too many, none, duplicate and foreign choices', () => {
    expect(() => submitBallot(t.db, round, 'v', ids.slice(0, 3))).toThrow(/höchstens 2/)
    expect(() => submitBallot(t.db, round, 'v', [])).toThrow(/mindestens/)
    expect(() => submitBallot(t.db, round, 'v', [ids[0]!, ids[0]!])).toThrow(/einmal/)
    expect(() => submitBallot(t.db, round, 'v', [ids[3]!])).toThrow(/gehört nicht/)
    expect(roundResults(t.db, round).ballots).toBe(0)
  })

  it('rejects a closed round', () => {
    closeRound(t.db, round)
    expect(() => submitBallot(t.db, round, 'v', [ids[0]!])).toThrow(/geschlossen/)
  })

  it('replaces a changed ballot instead of counting it twice', () => {
    submitBallot(t.db, round, 'v', [ids[0]!, ids[1]!])
    submitBallot(t.db, round, 'v', [ids[2]!])
    expect(roundResults(t.db, round).ballots).toBe(1)
    expect(votes()).toEqual({ [ids[0]!]: 0, [ids[1]!]: 0, [ids[2]!]: 1 })
  })
})

describe('public view', () => {
  it('hides drafts and unknown rounds', () => {
    expect(publicRound(t.db, round, null)).toBeNull()
    expect(publicRound(t.db, 999, null)).toBeNull()
    expect(currentRound(t.db, null)).toBeNull()
  })

  it('shows open counts without a vote and marks own choices', () => {
    openRound(t.db, round)
    submitBallot(t.db, round, 'other', [ids[0]!])

    for (const voter of [null, 'me']) {
      const before = publicRound(t.db, round, voter)!
      expect(before.ballots).toBe(1)
      expect(before.options.map((o) => o.votes)).toEqual([1, 0, 0])
      expect(before.myChoices).toEqual([])
    }

    submitBallot(t.db, round, 'me', [ids[1]!])
    const after = currentRound(t.db, 'me')!
    expect(after.ballots).toBe(2)
    expect(after.myChoices).toEqual([ids[1]])
    expect(JSON.stringify(after)).not.toContain('other')

    closeRound(t.db, round)
    expect(publicRound(t.db, round, null)!.ballots).toBe(2)
  })

  it('lists closed rounds newest closed first, without drafts and the open one', () => {
    const make = (title: string) => createRound(t.db, { title, maxChoices: 1, gameIds: [ids[0]!] })
    const [second, open] = [make('Zwei'), make('Offen')]
    make('Entwurf')
    const close = (id: number, at: string) => {
      openRound(t.db, id)
      closeRound(t.db, id)
      t.db.prepare('UPDATE rounds SET closed_at = ? WHERE id = ?').run(at, id)
    }
    close(second, '2026-01-01T00:00:00.000Z')
    close(round, '2026-02-01T00:00:00.000Z')
    openRound(t.db, open)

    expect(listClosedRounds(t.db).map((r) => r.id)).toEqual([round, second])
    expect(currentRound(t.db, null)!.round.id).toBe(open)
    closeRound(t.db, open)
    expect(currentRound(t.db, null)!.round.id).toBe(open)
  })
})

describe('deleting rounds', () => {
  const count = (table: string) => (t.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n

  it.each(['draft', 'open', 'closed'])('removes a %s round with its ballots, but keeps the games', (status) => {
    if (status !== 'draft') {
      openRound(t.db, round)
      submitBallot(t.db, round, 'v', [ids[0]!])
    }
    if (status === 'closed') {
      closeRound(t.db, round)
      selectWinners(t.db, round, [ids[0]!])
    }
    const games = listGames(t.db)

    deleteRound(t.db, round)

    for (const table of ['rounds', 'round_options', 'ballots', 'ballot_choices']) expect(count(table), table).toBe(0)
    expect(listGames(t.db)).toEqual(games)
  })

  it('rejects an unknown id', () => {
    expect(() => deleteRound(t.db, 999)).toThrow('Diese Abstimmung gibt es nicht.')
    expect(count('rounds')).toBe(1)
  })
})

describe('rounds', () => {
  it('allows only one open round, and reopening when none is open', () => {
    const second = createRound(t.db, { title: 'Zwei', maxChoices: 1, gameIds: [ids[0]!] })
    openRound(t.db, round)
    expect(() => openRound(t.db, second)).toThrow(/andere Abstimmung/)
    // The database itself enforces it too.
    expect(() => t.db.prepare("UPDATE rounds SET status = 'open' WHERE id = ?").run(second)).toThrow(/UNIQUE/)
    closeRound(t.db, round)
    openRound(t.db, second)
    expect(() => openRound(t.db, round)).toThrow(/andere Abstimmung/)
    closeRound(t.db, second)
    expect(() => openRound(t.db, round)).not.toThrow()
  })

  it('validates max_choices and locks options after the draft', () => {
    expect(() => createRound(t.db, { title: 'x', maxChoices: 2, gameIds: [ids[0]!] })).toThrow(/1 bis 1/)
    openRound(t.db, round)
    expect(() => updateDraft(t.db, round, { title: 'x', maxChoices: 1, gameIds: ids })).toThrow(/Entwurf/)
  })

  it('selects winners only by hand and only after closing', () => {
    openRound(t.db, round)
    expect(() => selectWinners(t.db, round, [ids[0]!])).toThrow(/Schließen/)
    closeRound(t.db, round)
    expect(listGames(t.db).every((g) => g.status === 'idea')).toBe(true)
    expect(() => selectWinners(t.db, round, [ids[3]!])).toThrow(/gehört nicht/)
    selectWinners(t.db, round, [ids[0]!, ids[1]!])
    expect(listGames(t.db).filter((g) => g.status === 'selected')).toHaveLength(2)
  })
})
