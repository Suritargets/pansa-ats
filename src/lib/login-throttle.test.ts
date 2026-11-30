import { describe, expect, it } from 'vitest'
import {
  ATTEMPT_RETENTION_DAYS,
  clientIpFromForwardedFor,
  isLockedOut,
  LOCKOUT_WINDOW_MS,
  lockoutWindowStart,
  MAX_FAILURES_PER_EMAIL,
  MAX_FAILURES_PER_IP,
} from './login-throttle'

describe('lockoutWindowStart', () => {
  it('subtracts exactly the lockout window from the reference time', () => {
    const now = new Date('2026-11-30T12:00:00Z')
    expect(lockoutWindowStart(now).getTime()).toBe(now.getTime() - LOCKOUT_WINDOW_MS)
  })
})

describe('isLockedOut', () => {
  it('is not locked out below both thresholds', () => {
    expect(isLockedOut(MAX_FAILURES_PER_EMAIL - 1, MAX_FAILURES_PER_IP - 1)).toBe(false)
  })

  it('locks out once the per-email threshold is reached, even with a clean IP', () => {
    expect(isLockedOut(MAX_FAILURES_PER_EMAIL, 0)).toBe(true)
  })

  it('locks out once the per-IP threshold is reached, even with a clean email', () => {
    expect(isLockedOut(0, MAX_FAILURES_PER_IP)).toBe(true)
  })

  it('locks out past either threshold', () => {
    expect(isLockedOut(MAX_FAILURES_PER_EMAIL + 3, 0)).toBe(true)
  })

  it('treats the retention constant as a sane positive window (sanity check on the exported constant)', () => {
    expect(ATTEMPT_RETENTION_DAYS).toBeGreaterThan(0)
  })
})

describe('clientIpFromForwardedFor', () => {
  it('returns null for a missing header', () => {
    expect(clientIpFromForwardedFor(null)).toBeNull()
  })

  it('returns null for an empty or whitespace-only header', () => {
    expect(clientIpFromForwardedFor('')).toBeNull()
    expect(clientIpFromForwardedFor('   ')).toBeNull()
  })

  it('takes the first address, which is the real client IP behind Vercel', () => {
    expect(clientIpFromForwardedFor('203.0.113.4, 70.41.3.18, 150.172.238.178')).toBe('203.0.113.4')
  })

  it('trims surrounding whitespace around the first address', () => {
    expect(clientIpFromForwardedFor('  203.0.113.4  , 70.41.3.18')).toBe('203.0.113.4')
  })

  it('works for a single-address header', () => {
    expect(clientIpFromForwardedFor('203.0.113.4')).toBe('203.0.113.4')
  })

  it('caps the result at 64 characters so a hostile header cannot blow up storage', () => {
    const huge = 'a'.repeat(200)
    const result = clientIpFromForwardedFor(huge)
    expect(result).toHaveLength(64)
  })
})
