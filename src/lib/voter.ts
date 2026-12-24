import { cookies } from 'next/headers'
import { authConfig, cookieSecure } from './config.ts'
import { VOTER_SECONDS, createVoterToken, readVoterToken, voterHash } from './tokens.ts'

export const VOTER_COOKIE = 'kt_voter'

async function currentVoterId(): Promise<string | null> {
  const store = await cookies()
  return readVoterToken(store.get(VOTER_COOKIE)?.value, authConfig().secret)
}

export async function currentVoterHash(): Promise<string | null> {
  const id = await currentVoterId()
  return id ? voterHash(authConfig().secret, id) : null
}

/** For server actions: returns this browser's id (new if needed) plus a function that stores the cookie. */
export async function voterForBallot() {
  const { secret } = authConfig()
  const existing = await currentVoterId()
  const token = createVoterToken(secret, existing ?? undefined)
  const id = readVoterToken(token, secret)!
  return {
    hash: voterHash(secret, id),
    async remember() {
      const store = await cookies()
      store.set(VOTER_COOKIE, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: cookieSecure(),
        path: '/',
        maxAge: VOTER_SECONDS,
      })
    },
  }
}
