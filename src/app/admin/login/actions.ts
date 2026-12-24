'use server'

import { redirect } from 'next/navigation'
import type { ActionState } from '../../../lib/action-state.ts'
import { startSession } from '../../../lib/auth.ts'
import { authConfig } from '../../../lib/config.ts'
import { safeEqual } from '../../../lib/tokens.ts'

export async function login(_previous: ActionState, data: FormData): Promise<ActionState> {
  const password = data.get('password')
  if (typeof password !== 'string' || !safeEqual(password, authConfig().password)) {
    return { message: 'Das Passwort ist falsch.' }
  }
  await startSession()
  redirect('/admin')
}
