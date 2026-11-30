import { describe, expect, it } from 'vitest'
import { autoMap, duplicateKey, exampleCsv, IMPORT_FIELDS, parseDate, validateRow } from './import-fields'

describe('autoMap', () => {
  it('maps a header to a field by exact label match (case/diacritic-insensitive via normalization)', () => {
    const map = autoMap(['Voornaam', 'Achternaam'], IMPORT_FIELDS.candidates)
    expect(map.firstName).toBe('Voornaam')
    expect(map.lastName).toBe('Achternaam')
  })

  it('maps a header via an alias', () => {
    const map = autoMap(['E-mail', 'Mobiel'], IMPORT_FIELDS.candidates)
    expect(map.email).toBe('E-mail')
    expect(map.phone).toBe('Mobiel')
  })

  it('never assigns the same header to two different fields', () => {
    // "email" is an alias for the candidate's own email; it should not also get reused for notes etc.
    const map = autoMap(['email'], IMPORT_FIELDS.candidates)
    const usedHeaders = Object.values(map)
    expect(new Set(usedHeaders).size).toBe(usedHeaders.length)
  })

  it('leaves a field unmapped when no header matches', () => {
    const map = autoMap(['Voornaam'], IMPORT_FIELDS.candidates)
    expect(map.lastName).toBeUndefined()
  })
})

describe('parseDate', () => {
  it('parses an ISO date', () => {
    expect(parseDate('2026-03-05')).toBe('2026-03-05')
  })

  it('parses a dd-mm-yyyy date', () => {
    expect(parseDate('05-03-2026')).toBe('2026-03-05')
  })

  it('parses a dd/mm/yyyy date', () => {
    expect(parseDate('05/03/2026')).toBe('2026-03-05')
  })

  it('pads single-digit day and month in the output', () => {
    expect(parseDate('5-3-2026')).toBe('2026-03-05')
  })

  it('rejects a calendar-invalid date (31 February)', () => {
    expect(parseDate('31-02-2026')).toBeNull()
  })

  it('rejects an unrecognized format', () => {
    expect(parseDate('March 5th, 2026')).toBeNull()
  })

  it('rejects garbage input', () => {
    expect(parseDate('not a date')).toBeNull()
  })
})

describe('validateRow', () => {
  it('flags missing required fields', () => {
    const { errors } = validateRow('candidates', { lastName: 'Ramdin' })
    expect(errors).toContain('Voornaam is verplicht')
  })

  it('passes a minimal valid candidate row through unchanged', () => {
    const { values, errors } = validateRow('candidates', { firstName: 'Anita', lastName: 'Ramdin' })
    expect(errors).toEqual([])
    expect(values.firstName).toBe('Anita')
    expect(values.lastName).toBe('Ramdin')
  })

  it('flags an invalid email', () => {
    const { errors } = validateRow('candidates', { firstName: 'A', lastName: 'B', email: 'not-an-email' })
    expect(errors).toContain('E-mail is ongeldig')
  })

  it('accepts a blank optional email', () => {
    const { errors } = validateRow('candidates', { firstName: 'A', lastName: 'B', email: '' })
    expect(errors).toEqual([])
  })

  it('normalizes a valid date of birth to ISO and flags an invalid one', () => {
    const ok = validateRow('candidates', { firstName: 'A', lastName: 'B', dateOfBirth: '21-07-1990' })
    expect(ok.errors).toEqual([])
    expect(ok.values.dateOfBirth).toBe('1990-07-21')

    const bad = validateRow('candidates', { firstName: 'A', lastName: 'B', dateOfBirth: 'nonsense' })
    expect(bad.errors).toContain('Geboortedatum is ongeldig (gebruik jjjj-mm-dd of dd-mm-jjjj)')
  })

  it('normalizes gender from a Dutch or English synonym and flags an unrecognized one', () => {
    const vrouw = validateRow('candidates', { firstName: 'A', lastName: 'B', gender: 'Female' })
    expect(vrouw.values.gender).toBe('vrouw')

    const bad = validateRow('candidates', { firstName: 'A', lastName: 'B', gender: 'other' })
    expect(bad.errors).toContain('Geslacht moet man of vrouw zijn')
  })

  it('normalizes client status and flags an unrecognized one', () => {
    const active = validateRow('clients', { name: 'Acme', status: 'Actief' })
    expect(active.values.status).toBe('active')

    const bad = validateRow('clients', { name: 'Acme', status: 'onbekend' })
    expect(bad.errors).toContain('Status moet prospect, actief of inactief zijn')
  })

  it('normalizes supplier kind and flags an unrecognized one', () => {
    const medical = validateRow('suppliers', { name: 'Kliniek', kind: 'Medisch' })
    expect(medical.values.kind).toBe('medical')

    const bad = validateRow('suppliers', { name: 'Kliniek', kind: 'onbekend' })
    expect(bad.errors.some((e) => e.startsWith('Soort is onbekend'))).toBe(true)
  })
})

describe('duplicateKey', () => {
  it('keys a candidate by email, case-insensitively, when present', () => {
    expect(duplicateKey('candidates', { email: 'Anita@Example.com', idNumber: '123' })).toBe('email:anita@example.com')
  })

  it('falls back to the ID number when there is no email', () => {
    expect(duplicateKey('candidates', { email: '', idNumber: 'ABC123' })).toBe('id:abc123')
  })

  it('is null for a candidate with neither email nor ID number', () => {
    expect(duplicateKey('candidates', { email: '', idNumber: '' })).toBeNull()
  })

  it('keys a client or supplier by name, case-insensitively', () => {
    expect(duplicateKey('clients', { name: 'Acme N.V.' })).toBe('name:acme n.v.')
  })

  it('is null for a client without a name', () => {
    expect(duplicateKey('clients', { name: '' })).toBeNull()
  })
})

describe('exampleCsv', () => {
  it('starts with a UTF-8 BOM so accented characters open correctly in Excel', () => {
    const csv = exampleCsv('clients')
    expect(csv.charCodeAt(0)).toBe(0xfeff)
  })

  it('uses semicolons as the delimiter and CRLF line endings', () => {
    const csv = exampleCsv('clients')
    const lines = csv.split('\r\n')
    expect(lines.length).toBeGreaterThan(1)
    expect(lines[0].replace('﻿', '')).toContain(';')
  })

  it('does not quote a cell that only contains a comma, since the delimiter is a semicolon', () => {
    const csv = exampleCsv('candidates')
    // The seeded example notes ("Voorbeeldrij, verwijder vóór importeren") contain a comma but no
    // semicolon/quote/newline, so the cell should pass through unquoted.
    expect(csv).toContain('Voorbeeldrij, verwijder')
    expect(csv).not.toContain('"Voorbeeldrij, verwijder')
  })

  it('includes the header row with every field label for the entity', () => {
    const csv = exampleCsv('suppliers')
    const header = csv.split('\r\n')[0].replace('﻿', '')
    for (const field of IMPORT_FIELDS.suppliers) {
      expect(header).toContain(field.label)
    }
  })
})
