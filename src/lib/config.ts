type Env = Record<string, string | undefined>

export const MIN_SECRET_LENGTH = 32

/** Returns every problem with the authentication settings (empty = fine). */
export function configProblems(env: Env = process.env): string[] {
  const problems: string[] = []
  if (!env.ADMIN_PASSWORD) problems.push('ADMIN_PASSWORD fehlt.')
  if (!env.SESSION_SECRET) problems.push('SESSION_SECRET fehlt.')
  else if (env.NODE_ENV === 'production' && env.SESSION_SECRET.length < MIN_SECRET_LENGTH) {
    problems.push(`SESSION_SECRET ist zu kurz (mindestens ${MIN_SECRET_LENGTH} Zeichen).`)
  }
  return problems
}

export function authConfig(env: Env = process.env): { password: string; secret: string } {
  const problems = configProblems(env)
  if (problems.length > 0) {
    throw new Error(`Konfiguration unvollständig: ${problems.join(' ')} Siehe .env.example.`)
  }
  return { password: env.ADMIN_PASSWORD!, secret: env.SESSION_SECRET! }
}

export function cookieSecure(env: Env = process.env): boolean {
  return env.NODE_ENV === 'production' && env.COOKIE_SECURE !== 'false'
}
