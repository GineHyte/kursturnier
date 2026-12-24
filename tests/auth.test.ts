import { describe, expect, it } from 'vitest'
import { authConfig, configProblems, cookieSecure } from '../src/lib/config.ts'
import { createRateLimiter } from '../src/lib/rate-limit.ts'
import {
  SESSION_SECONDS, createSessionToken, createVoterToken, readVoterToken, safeEqual, verifySessionToken,
} from '../src/lib/tokens.ts'

const secret = 's'.repeat(40)

describe('session token', () => {
  const now = Date.parse('2026-01-01T00:00:00Z')

  it('is valid until it expires', () => {
    const token = createSessionToken(secret, now)
    expect(verifySessionToken(token, secret, now)).toBe(true)
    expect(verifySessionToken(token, secret, now + SESSION_SECONDS * 1000 - 1000)).toBe(true)
    expect(verifySessionToken(token, secret, now + SESSION_SECONDS * 1000)).toBe(false)
  })

  it('rejects wrong secrets, forged expiry and garbage', () => {
    const [expires, signature] = createSessionToken(secret, now).split('.')
    expect(verifySessionToken(`${Number(expires) + 1}.${signature}`, secret, now)).toBe(false)
    expect(verifySessionToken(`${expires}.${signature}`, 'x'.repeat(40), now)).toBe(false)
    for (const bad of [undefined, '', 'a.b', `${expires}.`, `${expires}.${signature}.x`]) {
      expect(verifySessionToken(bad, secret, now)).toBe(false)
    }
  })

  it('does not accept a voter token as a session', () => {
    expect(verifySessionToken(createVoterToken(secret, '9999999999'), secret)).toBe(false)
  })

  it('verifies voter cookies', () => {
    const token = createVoterToken(secret, 'abc')
    expect(readVoterToken(token, secret)).toBe('abc')
    expect(readVoterToken(token.replace('abc', 'abd'), secret)).toBeNull()
  })
})

describe('configuration', () => {
  it('refuses missing or short secrets in production', () => {
    expect(configProblems({ NODE_ENV: 'production' })).toHaveLength(2)
    expect(() => authConfig({ NODE_ENV: 'production', ADMIN_PASSWORD: 'p', SESSION_SECRET: 'kurz' })).toThrow(/32/)
    expect(authConfig({ NODE_ENV: 'production', ADMIN_PASSWORD: 'p', SESSION_SECRET: secret }).password).toBe('p')
  })

  it('uses secure cookies in production unless switched off', () => {
    expect(cookieSecure({ NODE_ENV: 'production' })).toBe(true)
    expect(cookieSecure({ NODE_ENV: 'production', COOKIE_SECURE: 'false' })).toBe(false)
  })

  it('compares strings and limits attempts', () => {
    expect(safeEqual('a', 'a')).toBe(true)
    expect(safeEqual('a', 'ab')).toBe(false)
    const limiter = createRateLimiter(2, 1000)
    expect([limiter.take('k', 0), limiter.take('k', 1), limiter.take('k', 2), limiter.take('k', 1001)]).toEqual([true, true, false, true])
  })
})
