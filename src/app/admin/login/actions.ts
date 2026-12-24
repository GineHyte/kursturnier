'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { ActionState } from '../../../lib/action-state.ts'
import { startSession } from '../../../lib/auth.ts'
import { authConfig } from '../../../lib/config.ts'
import { createRateLimiter } from '../../../lib/rate-limit.ts'
import { safeEqual } from '../../../lib/tokens.ts'

const WINDOW = 15 * 60 * 1000
const perClient = createRateLimiter(8, WINDOW)
const overall = createRateLimiter(100, WINDOW)

export async function login(_previous: ActionState, data: FormData): Promise<ActionState> {
  // Behind Caddy this header holds the real client address. It stays in memory only.
  const client = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'direct'
  if (!perClient.take(client) || !overall.take('all')) {
    return { message: 'Zu viele Versuche. Warte 15 Minuten und versuch es dann noch einmal.' }
  }
  const password = data.get('password')
  if (typeof password !== 'string' || !safeEqual(password, authConfig().password)) {
    return { message: 'Das Passwort ist falsch.' }
  }
  perClient.reset(client)
  await startSession()
  redirect('/admin')
}
