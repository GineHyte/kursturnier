// Runs the standalone production build locally (the Docker image starts server.js directly).
import { cpSync, existsSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const standalone = join(root, '.next', 'standalone')

if (!existsSync(join(standalone, 'server.js'))) {
  console.error('Kein Build gefunden. Zuerst: npm run build')
  process.exit(1)
}
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'))

process.env.NODE_ENV = 'production'
// server.js changes the working directory, so the database path must be absolute.
process.env.DATABASE_PATH = resolve(root, process.env.DATABASE_PATH || './data/kursturnier.db')
process.env.HOSTNAME = process.env.HOST || '0.0.0.0'

// Only the .env in the project root counts, not the copy made at build time.
rmSync(join(standalone, '.env'), { force: true })
cpSync(join(root, '.next', 'static'), join(standalone, '.next', 'static'), { recursive: true })
process.chdir(standalone)
await import(pathToFileURL(join(standalone, 'server.js')).href)
