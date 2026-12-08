import { describe, expect, it } from 'vitest'
import { agreementState, currentPeriodEnd, daysLeft, noticeDeadline } from './service-agreements'
import type { AgreementDates } from './service-agreements'

const TODAY = new Date('2026-11-30T00:00:00Z')

function makeAgreement(overrides: Partial<AgreementDates> = {}): AgreementDates {
  return {
    status: 'active',
    startDate: '2024-01-01',
    endDate: '2027-06-01',
    termMonths: 12,
    autoRenew: false,
    noticeDays: 30,
    ...overrides,
  }
}

describe('currentPeriodEnd', () => {
  it('returns null without an end date', () => {
    expect(currentPeriodEnd(makeAgreement({ endDate: null }), TODAY)).toBeNull()
  })

  it('returns null for an invalid end date', () => {
    expect(currentPeriodEnd(makeAgreement({ endDate: 'not-a-date' }), TODAY)).toBeNull()
  })

  it('returns the end date unchanged when auto-renew is off', () => {
    expect(currentPeriodEnd(makeAgreement({ endDate: '2025-01-01', autoRenew: false }), TODAY)).toBe('2025-01-01')
  })

  it('returns the end date unchanged when the term is less than a month, even with auto-renew on', () => {
    expect(currentPeriodEnd(makeAgreement({ endDate: '2025-01-01', autoRenew: true, termMonths: 0 }), TODAY)).toBe('2025-01-01')
  })

  it('leaves a future end date untouched with auto-renew on', () => {
    expect(currentPeriodEnd(makeAgreement({ endDate: '2027-06-01', autoRenew: true, termMonths: 12 }), TODAY)).toBe('2027-06-01')
  })

  it('rolls a lapsed end date forward by one term when a single step reaches today', () => {
    // 2025-11-30 + 12 months lands exactly on TODAY.
    expect(currentPeriodEnd(makeAgreement({ endDate: '2025-11-30', autoRenew: true, termMonths: 12 }), TODAY)).toBe(
      '2026-11-30'
    )
  })

  it('rolls a lapsed end date forward by multiple terms until it reaches today or later', () => {
    // 2025-01-15 stepping by 6 months: 2025-07-15, 2026-01-15, 2026-07-15, 2027-01-15 (first >= TODAY).
    expect(currentPeriodEnd(makeAgreement({ endDate: '2025-01-15', autoRenew: true, termMonths: 6 }), TODAY)).toBe(
      '2027-01-15'
    )
  })
})

describe('noticeDeadline', () => {
  it('returns null without a resolvable period end', () => {
    expect(noticeDeadline(makeAgreement({ endDate: null }), TODAY)).toBeNull()
  })

  it('is noticeDays before the current period end', () => {
    expect(noticeDeadline(makeAgreement({ endDate: '2026-12-31', autoRenew: false, noticeDays: 30 }), TODAY)).toBe(
      '2026-12-01'
    )
  })
})

describe('daysLeft', () => {
  it('returns null without a date', () => {
    expect(daysLeft(null, TODAY)).toBeNull()
  })

  it('returns null for an invalid date', () => {
    expect(daysLeft('nope', TODAY)).toBeNull()
  })

  it('counts whole calendar days to a future date', () => {
    expect(daysLeft('2026-12-10', TODAY)).toBe(10)
  })

  it('is negative for a date in the past', () => {
    expect(daysLeft('2026-11-20', TODAY)).toBe(-10)
  })
})

describe('agreementState', () => {
  it('is draft regardless of dates', () => {
    expect(agreementState(makeAgreement({ status: 'draft', endDate: '2020-01-01' }), TODAY)).toBe('draft')
  })

  it('is cancelled regardless of dates', () => {
    expect(agreementState(makeAgreement({ status: 'cancelled', endDate: '2030-01-01' }), TODAY)).toBe('cancelled')
  })

  it('is open_ended for an active agreement without an end date', () => {
    expect(agreementState(makeAgreement({ status: 'active', endDate: null }), TODAY)).toBe('open_ended')
  })

  it('is running well before the notice window', () => {
    expect(
      agreementState(makeAgreement({ status: 'active', endDate: '2027-06-01', autoRenew: false, noticeDays: 30 }), TODAY)
    ).toBe('running')
  })

  it('is notice inside the notice window', () => {
    expect(
      agreementState(makeAgreement({ status: 'active', endDate: '2026-12-15', autoRenew: false, noticeDays: 30 }), TODAY)
    ).toBe('notice')
  })

  it('is expired once the end date has passed and it does not auto-renew', () => {
    expect(
      agreementState(makeAgreement({ status: 'active', endDate: '2026-11-01', autoRenew: false, noticeDays: 30 }), TODAY)
    ).toBe('expired')
  })

  it('is not expired past the end date when it auto-renews, since the period rolls forward', () => {
    const state = agreementState(
      makeAgreement({ status: 'active', endDate: '2025-11-30', autoRenew: true, termMonths: 12, noticeDays: 30 }),
      TODAY
    )
    expect(state).not.toBe('expired')
  })
})
