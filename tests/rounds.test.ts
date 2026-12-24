import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { listGames } from '../src/lib/games.ts'
import {
  closeRound, createRound, openRound, publicVoteView, roundResults, selectWinners, submitBallot, updateDraft,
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

describe('count hiding', () => {
  it('shows no counts before voting, shows them after voting or closing', () => {
    expect(publicVoteView(t.db, null)).toBeNull() // drafts are invisible
    openRound(t.db, round)
    submitBallot(t.db, round, 'other', [ids[0]!])

    for (const voter of [null, 'me']) {
      const before = publicVoteView(t.db, voter)!
      expect(before.ballots).toBeNull()
      expect(before.options.every((o) => o.votes === null)).toBe(true)
    }

    submitBallot(t.db, round, 'me', [ids[1]!])
    const after = publicVoteView(t.db, 'me')!
    expect(after.ballots).toBe(2)
    expect(after.myChoices).toEqual([ids[1]])

    closeRound(t.db, round)
    expect(publicVoteView(t.db, null)!.ballots).toBe(2)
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
