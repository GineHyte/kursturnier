import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const jar = new Map<string, string>()

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
  headers: async () => new Headers(),
}))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`)
  },
}))
vi.mock('next/cache', () => ({ revalidatePath: () => {} }))

const secret = 's'.repeat(40)
const dir = mkdtempSync(join(tmpdir(), 'kursturnier-actions-'))

beforeAll(() => {
  process.env.DATABASE_PATH = join(dir, 'test.db')
  process.env.ADMIN_PASSWORD = 'geheim'
  process.env.SESSION_SECRET = secret
})
beforeEach(() => jar.clear())
afterAll(async () => {
  const { getDb } = await import('../src/lib/db/index.ts')
  getDb().close()
  rmSync(dir, { recursive: true, force: true })
})

function form(values: Record<string, string>) {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.set(key, value)
  return data
}

describe('admin server actions', () => {
  it('all reject a call without a session and change nothing', async () => {
    const actions = await import('../src/app/admin/actions.ts')
    const { getDb } = await import('../src/lib/db/index.ts')
    const data = form({ id: '1', name: 'Kurs', color: 'gelb', title: 'x', lines: 'x' })
    const all = Object.entries(actions)
    expect(all.length).toBeGreaterThanOrEqual(16)

    for (const forged of [undefined, `9999999999.forged`]) {
      if (forged) jar.set('kt_admin', forged)
      for (const [name, action] of all) {
        const call = name === 'logout' ? (action as () => Promise<void>)() : (action as typeof actions.addCourse)({}, data)
        await expect(call, name).rejects.toThrow('REDIRECT /admin/login')
      }
    }
    for (const table of ['courses', 'games', 'point_entries', 'rounds']) {
      expect(getDb().prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()).toEqual({ n: 0 })
    }
  })

  it('work after logging in, and report German field errors', async () => {
    const { login } = await import('../src/app/admin/login/actions.ts')
    const { addCourse } = await import('../src/app/admin/actions.ts')
    expect((await login({}, form({ password: 'falsch' }))).message).toBe('Das Passwort ist falsch.')
    expect(jar.has('kt_admin')).toBe(false)
    await expect(login({}, form({ password: 'geheim' }))).rejects.toThrow('REDIRECT /admin')

    const bad = await addCourse({}, form({ name: '', color: 'gelb' }))
    expect(bad.fieldErrors?.name).toBe('Name fehlt.')
    expect((await addCourse({}, form({ name: 'Kurs', color: 'gelb' }))).ok).toBe(true)
    expect((await addCourse({}, form({ name: 'kurs', color: 'gelb' }))).message).toBe('Einen Kurs mit dem Namen „kurs“ gibt es schon.')
  })

  it('does not lock out login after repeated wrong passwords', async () => {
    const { login } = await import('../src/app/admin/login/actions.ts')
    for (let i = 0; i < 120; i++) {
      expect((await login({}, form({ password: 'falsch' }))).message).toBe('Das Passwort ist falsch.')
    }
    await expect(login({}, form({ password: 'geheim' }))).rejects.toThrow('REDIRECT /admin')
  })
})

describe('vote action', () => {
  it('stores only a hash and keeps one ballot per browser', async () => {
    const { submitVote } = await import('../src/app/abstimmung/actions.ts')
    const { getDb } = await import('../src/lib/db/index.ts')
    const { createGame } = await import('../src/lib/games.ts')
    const { createRound, openRound, roundResults } = await import('../src/lib/rounds.ts')
    const game = createGame(getDb(), { title: 'Ball', description: '', status: 'idea' })
    const round = createRound(getDb(), { title: 'R', maxChoices: 1, gameIds: [game] })
    openRound(getDb(), round)

    const data = form({ roundId: String(round), gameIds: String(game) })
    expect((await submitVote({}, data)).ok).toBe(true)
    expect((await submitVote({}, data)).ok).toBe(true)
    expect(roundResults(getDb(), round).ballots).toBe(1)

    const voterId = jar.get('kt_voter')!.split('.')[0]!
    const { voter_hash } = getDb().prepare('SELECT voter_hash FROM ballots').get() as { voter_hash: string }
    expect(voter_hash).not.toContain(voterId)
  })
})

describe('delete round action', () => {
  it('needs a session, then deletes and redirects to the list', async () => {
    const { removeRound } = await import('../src/app/admin/actions.ts')
    const { login } = await import('../src/app/admin/login/actions.ts')
    const { getDb } = await import('../src/lib/db/index.ts')
    const { createGame } = await import('../src/lib/games.ts')
    const { createRound, getRound } = await import('../src/lib/rounds.ts')
    const game = createGame(getDb(), { title: 'Seil', description: '', status: 'idea' })
    const id = createRound(getDb(), { title: 'Weg', maxChoices: 1, gameIds: [game] })

    await expect(removeRound({}, form({ id: String(id) }))).rejects.toThrow('REDIRECT /admin/login')
    expect(getRound(getDb(), id)).not.toBeNull()

    await expect(login({}, form({ password: 'geheim' }))).rejects.toThrow('REDIRECT /admin')
    await expect(removeRound({}, form({ id: String(id) }))).rejects.toThrow('REDIRECT /admin/abstimmungen')
    expect(getRound(getDb(), id)).toBeNull()
  })
})
