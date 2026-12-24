'use server'

import { redirect } from 'next/navigation'
import type { ActionState } from '../../lib/action-state.ts'
import { adminAction } from '../../lib/admin-action.ts'
import { endSession, requireAdmin } from '../../lib/auth.ts'
import { createCourse, deleteCourse, updateCourse } from '../../lib/courses.ts'
import { bulkAddGames, createGame, deleteGame, updateGame } from '../../lib/games.ts'
import { formatSigned, plural } from '../../lib/format.ts'
import { addEntry, deleteEntry } from '../../lib/points.ts'
import { closeRound, createRound, deleteRound, openRound, selectWinners, updateDraft } from '../../lib/rounds.ts'
import { courseSchema, gameSchema, idSchema, pointSchema, roundSchema } from '../../lib/schemas.ts'

const fields = (data: FormData) => Object.fromEntries(data)
const idOf = (data: FormData) => idSchema.parse(data.get('id'))
const roundFields = (data: FormData) => roundSchema.parse({ ...fields(data), gameIds: data.getAll('gameIds') })

export async function logout(): Promise<void> {
  await requireAdmin()
  await endSession()
  redirect('/admin/login')
}

// Points
export async function addPoints(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    const input = pointSchema.parse(fields(data))
    addEntry(db, input)
    return `Gespeichert: ${formatSigned(input.amount)} Punkte.`
  })
}

export async function removeEntry(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    deleteEntry(db, idOf(data))
    return 'Eintrag gelöscht.'
  })
}

// Courses
export async function addCourse(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    createCourse(db, courseSchema.parse(fields(data)))
    return 'Kurs angelegt.'
  })
}

export async function editCourse(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    updateCourse(db, idOf(data), courseSchema.parse(fields(data)))
    return 'Kurs gespeichert.'
  })
}

export async function removeCourse(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    deleteCourse(db, idOf(data))
    return 'Kurs gelöscht.'
  })
}

// Games
export async function addGame(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    createGame(db, gameSchema.parse(fields(data)))
    return 'Spiel angelegt.'
  })
}

export async function addGamesBulk(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    const { added, skipped } = bulkAddGames(db, String(data.get('lines') ?? ''))
    const rest = skipped ? ` ${skipped} schon vorhanden und übersprungen.` : ''
    return `${plural(added, 'Spiel', 'Spiele')} angelegt.${rest}`
  })
}

export async function editGame(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    updateGame(db, idOf(data), gameSchema.parse(fields(data)))
    return 'Spiel gespeichert.'
  })
}

export async function removeGame(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    deleteGame(db, idOf(data))
    return 'Spiel gelöscht.'
  })
}

// Voting rounds
export async function addRound(_: ActionState, data: FormData): Promise<ActionState> {
  let id = 0
  const state = await adminAction((db) => {
    id = createRound(db, roundFields(data))
    return 'Entwurf angelegt.'
  })
  if (state.ok) redirect(`/admin/abstimmungen/${id}`)
  return state
}

export async function editRound(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    updateDraft(db, idOf(data), roundFields(data))
    return 'Entwurf gespeichert.'
  })
}

export async function removeRound(_: ActionState, data: FormData): Promise<ActionState> {
  const state = await adminAction((db) => {
    deleteRound(db, idOf(data))
    return 'Abstimmung gelöscht.'
  })
  if (state.ok) redirect('/admin/abstimmungen')
  return state
}

export async function startRound(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    openRound(db, idOf(data))
    return 'Die Abstimmung ist offen.'
  })
}

export async function stopRound(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    closeRound(db, idOf(data))
    return 'Die Abstimmung ist geschlossen.'
  })
}

export async function markWinners(_: ActionState, data: FormData): Promise<ActionState> {
  return adminAction((db) => {
    const gameIds = idSchema.array().parse(data.getAll('gameIds'))
    selectWinners(db, idOf(data), gameIds)
    return `${plural(gameIds.length, 'Spiel', 'Spiele')} als „Ausgewählt“ markiert.`
  })
}
