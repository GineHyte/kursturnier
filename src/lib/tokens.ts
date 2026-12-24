import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'

export const SESSION_SECONDS = 7 * 24 * 60 * 60
export const VOTER_SECONDS = 365 * 24 * 60 * 60

const hmac = (secret: string, data: string) => createHmac('sha256', secret).update(data).digest('base64url')

/** Constant-time string comparison (hashing first hides the length). */
export function safeEqual(a: string, b: string): boolean {
  const digest = (s: string) => createHash('sha256').update(s).digest()
  return timingSafeEqual(digest(a), digest(b))
}

export function createSessionToken(secret: string, now = Date.now()): string {
  const expires = Math.floor(now / 1000) + SESSION_SECONDS
  return `${expires}.${hmac(secret, `admin-session.${expires}`)}`
}

export function verifySessionToken(token: string | undefined, secret: string, now = Date.now()): boolean {
  if (!token) return false
  const [expires, signature, ...rest] = token.split('.')
  if (!expires || !signature || rest.length > 0 || !/^\d+$/.test(expires)) return false
  if (!safeEqual(signature, hmac(secret, `admin-session.${expires}`))) return false
  return Number(expires) * 1000 > now
}

export function createVoterToken(secret: string, id: string = randomUUID()): string {
  return `${id}.${hmac(secret, `voter.${id}`)}`
}

/** Returns the voter id if the signature is valid, otherwise null. */
export function readVoterToken(token: string | undefined, secret: string): string | null {
  if (!token) return null
  const [id, signature, ...rest] = token.split('.')
  if (!id || !signature || rest.length > 0) return null
  return safeEqual(signature, hmac(secret, `voter.${id}`)) ? id : null
}

/** The only voter information stored in the database. */
export const voterHash = (secret: string, id: string) => hmac(secret, `voter-hash.${id}`)
