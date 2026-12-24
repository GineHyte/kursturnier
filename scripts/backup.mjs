// Consistent copy of the running database using SQLite's online backup API.
// Usage: node scripts/backup.mjs [target-file]
import Database from 'better-sqlite3'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

if (existsSync('.env')) process.loadEnvFile('.env')

const source = resolve(process.env.DATABASE_PATH || './data/kursturnier.db')
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)
const target = resolve(process.argv[2] || join(dirname(source), 'backups', `kursturnier-${stamp}.db`))

if (!existsSync(source)) {
  console.error(`Keine Datenbank unter ${source}`)
  process.exit(1)
}
if (target === source) {
  console.error('Ziel und Quelle dürfen nicht gleich sein.')
  process.exit(1)
}
mkdirSync(dirname(target), { recursive: true })

const db = new Database(source, { fileMustExist: true })
try {
  await db.backup(target)
  const copy = new Database(target, { fileMustExist: true })
  copy.pragma('journal_mode = DELETE') // one self-contained file, no -wal/-shm next to it
  const check = copy.pragma('integrity_check', { simple: true })
  copy.close()
  if (check !== 'ok') throw new Error(`Prüfung fehlgeschlagen: ${check}`)
  console.log(`Backup gespeichert: ${target}`)
} finally {
  db.close()
}
