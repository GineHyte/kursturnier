import { configProblems } from './lib/config.ts'
import { getDb } from './lib/db/index.ts'

/** Server start: refuse to run half-configured in production, then migrate the database. */
export function startup() {
  const problems = configProblems()
  if (process.env.NODE_ENV === 'production' && problems.length > 0) {
    console.error(`\nServer startet nicht: ${problems.join(' ')}\nSiehe .env.example.\n`)
    process.exit(1)
  }
  getDb()
}
