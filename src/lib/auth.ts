import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { authConfig, cookieSecure } from './config.ts'
import { SESSION_SECONDS, createSessionToken, verifySessionToken } from './tokens.ts'

export const SESSION_COOKIE = 'kt_admin'

export async function isAdmin(): Promise<boolean> {
  const store = await cookies()
  return verifySessionToken(store.get(SESSION_COOKIE)?.value, authConfig().secret)
}

/** Call at the top of every admin page and every admin server action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect('/admin/login')
}

export async function startSession(): Promise<void> {
  const store = await cookies()
  store.set(SESSION_COOKIE, createSessionToken(authConfig().secret), {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecure(),
    path: '/',
    maxAge: SESSION_SECONDS,
  })
}

export async function endSession(): Promise<void> {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
}
