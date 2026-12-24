'use server'

import { revalidatePath } from 'next/cache'
import type { ActionState } from '../../lib/action-state.ts'
import { getDb } from '../../lib/db/index.ts'
import { UserError } from '../../lib/errors.ts'
import { submitBallot } from '../../lib/rounds.ts'
import { idSchema } from '../../lib/schemas.ts'
import { voterForBallot } from '../../lib/voter.ts'

export async function submitVote(_previous: ActionState, data: FormData): Promise<ActionState> {
  const roundId = idSchema.safeParse(data.get('roundId'))
  const gameIds = idSchema.array().max(200).safeParse(data.getAll('gameIds'))
  if (!roundId.success || !gameIds.success) return { message: 'Die Eingabe ist ungültig. Lade die Seite neu.' }

  const voter = await voterForBallot()
  try {
    submitBallot(getDb(), roundId.data, voter.hash, gameIds.data)
  } catch (error) {
    revalidatePath('/abstimmung')
    if (error instanceof UserError) return { message: error.message }
    console.error(error)
    return { message: 'Deine Stimme wurde nicht gespeichert. Versuch es noch einmal.' }
  }
  await voter.remember()
  revalidatePath('/abstimmung')
  return { ok: true, message: 'Danke! Deine Stimme ist gespeichert.', stamp: Date.now() }
}
