import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import type { ActionState } from './action-state.ts'
import { requireAdmin } from './auth.ts'
import { getDb, type Db } from './db/index.ts'
import { UserError } from './errors.ts'

/**
 * The only way admin actions touch the database: the session is verified first,
 * on the server, for every single call.
 */
export async function adminAction(work: (db: Db) => string): Promise<ActionState> {
  await requireAdmin()
  try {
    const message = work(getDb())
    revalidatePath('/', 'layout')
    return { ok: true, message, stamp: Date.now() }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of error.issues) fieldErrors[String(issue.path[0] ?? 'form')] ??= issue.message
      return { message: 'Bitte prüfe deine Eingaben.', fieldErrors }
    }
    if (error instanceof UserError) return { message: error.message }
    console.error(error)
    return { message: 'Das hat nicht geklappt. Versuch es noch einmal.' }
  }
}
