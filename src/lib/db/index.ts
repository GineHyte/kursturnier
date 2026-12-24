import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { MIGRATIONS } from './migrations.ts'

export type Db = Database.Database

export function migrate(db: Db): void {
  db.transaction(() => {
    const version = db.pragma('user_version', { simple: true }) as number
    if (version > MIGRATIONS.length) {
      throw new Error(`Die Datenbank (Version ${version}) ist neuer als diese App (Version ${MIGRATIONS.length}).`)
    }
    for (let i = version; i < MIGRATIONS.length; i++) db.exec(MIGRATIONS[i]!)
    db.pragma(`user_version = ${MIGRATIONS.length}`)
  }).immediate()
}

export function openDatabase(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new Database(path)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.pragma('busy_timeout = 5000')
  migrate(db)
  return db
}

export function databasePath(): string {
  return resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATABASE_PATH || './data/kursturnier.db')
}

const globals = globalThis as { kursturnierDb?: Db }

export function getDb(): Db {
  return (globals.kursturnierDb ??= openDatabase(databasePath()))
}
