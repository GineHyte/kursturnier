// Fills an EMPTY database with obviously fake data for trying things out.
import { existsSync } from 'node:fs'
import { createCourse, listCourses } from '../src/lib/courses.ts'
import { databasePath, openDatabase } from '../src/lib/db/index.ts'
import { createGame } from '../src/lib/games.ts'
import { addEntry } from '../src/lib/points.ts'
import { createRound, openRound } from '../src/lib/rounds.ts'

if (process.env.NODE_ENV !== 'production' && existsSync('.env')) process.loadEnvFile('.env')
if (process.env.NODE_ENV === 'production') {
  console.error('seed:demo läuft nicht mit NODE_ENV=production.')
  process.exit(1)
}

const db = openDatabase(databasePath())
if (listCourses(db).length > 0) {
  console.error('Es gibt schon Kurse. seed:demo füllt nur eine leere Datenbank.')
  process.exit(1)
}

db.transaction(() => {
  const courses = (
    [
      ['D1', 'gelb', 120],
      ['D2', 'blau', 95],
      ['D3', 'koralle', 95],
      ['D4', 'limette', 60],
      ['D5', 'flieder', 0],
    ] as const
  ).map(([label, color, total]) => ({ id: createCourse(db, { name: `Demo-Kurs ${label}`, label, color }), total }))

  const games = Array.from({ length: 14 }, (_, i) =>
    createGame(db, {
      title: `Demo-Spiel ${i + 1}`,
      description: 'Erfundenes Beispiel, nur zum Ausprobieren.',
      status: i === 0 ? 'played' : 'idea',
    }),
  )

  let age = courses.length * 2
  for (const { id, total } of courses) {
    for (const amount of total ? [total - 20, 20] : []) {
      const when = new Date(Date.now() - age-- * 86_400_000)
      addEntry(db, { courseId: id, amount, reason: 'Demo-Eintrag (erfunden)', gameId: games[0]! }, when)
    }
  }

  openRound(db, createRound(db, { title: 'Demo-Abstimmung', maxChoices: 3, gameIds: games }))
})()

db.close()
console.log(`Demo-Daten angelegt in ${databasePath()}`)
