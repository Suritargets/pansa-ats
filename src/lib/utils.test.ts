import { describe, expect, it, vi } from 'vitest'
import { cn, daysSince, formatDate } from './utils'

describe('cn', () => {
  it('joins plain class names', () => {
    expect(cn('a', 'b')).toBe('a b')
  })

  it('drops falsy values', () => {
    expect(cn('a', false, null, undefined, '', 'b')).toBe('a b')
  })

  it('lets a later conflicting Tailwind class win over an earlier one', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4')
  })

  it('keeps non-conflicting classes from both sides', () => {
    expect(cn('text-sm font-bold', 'text-foreground')).toBe('text-sm font-bold text-foreground')
  })
})

describe('formatDate', () => {
  it('renders the em-dash for a missing value', () => {
    expect(formatDate(null)).toBe('—')
    expect(formatDate(undefined)).toBe('—')
  })

  it('renders the em-dash for an unparsable string', () => {
    expect(formatDate('not-a-date')).toBe('—')
  })

  it('formats an ISO date string in Dutch, day-month-year order', () => {
    expect(formatDate('2026-03-05')).toBe('5 mrt. 2026')
  })

  it('formats a Date object the same way as the equivalent ISO string', () => {
    expect(formatDate(new Date('2026-03-05T00:00:00Z'))).toBe(formatDate('2026-03-05'))
  })
})

describe('daysSince', () => {
  it('is zero for a timestamp right now', () => {
    expect(daysSince(new Date())).toBe(0)
  })

  it('floors partial days rather than rounding', () => {
    const almostTwoDaysAgo = new Date(Date.now() - (2 * 24 * 60 * 60 * 1000 - 1000))
    expect(daysSince(almostTwoDaysAgo)).toBe(1)
  })

  it('never returns a negative count for a timestamp in the future', () => {
    const inTheFuture = new Date(Date.now() + 24 * 60 * 60 * 1000)
    expect(daysSince(inTheFuture)).toBe(0)
  })

  it('accepts an ISO string the same way it accepts a Date', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-30T12:00:00Z'))
    expect(daysSince('2026-11-20T12:00:00Z')).toBe(10)
    expect(daysSince(new Date('2026-11-20T12:00:00Z'))).toBe(10)
    vi.useRealTimers()
  })
})
