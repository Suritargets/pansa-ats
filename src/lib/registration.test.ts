import { describe, expect, it } from 'vitest'
import { registrationLabel } from './registration'

describe('registrationLabel', () => {
  it('uses the paper registration number when present', () => {
    expect(registrationLabel({ registrationNumber: '1234', registrationSeq: 7 })).toBe('1234')
  })

  it('trims surrounding whitespace on the registration number', () => {
    expect(registrationLabel({ registrationNumber: '  5678  ', registrationSeq: 7 })).toBe('5678')
  })

  it('falls back to the padded sequence number when there is no registration number', () => {
    expect(registrationLabel({ registrationNumber: null, registrationSeq: 7 })).toBe('REG-00007')
  })

  it('falls back when the registration number is blank or only whitespace', () => {
    expect(registrationLabel({ registrationNumber: '   ', registrationSeq: 42 })).toBe('REG-00042')
  })

  it('pads the fallback to five digits and does not truncate larger sequences', () => {
    expect(registrationLabel({ registrationNumber: null, registrationSeq: 123456 })).toBe('REG-123456')
  })
})
