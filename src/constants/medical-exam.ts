/**
 * Medische keuring (per functie, onderdeel van pre-employment); bij spoed is het certificaat
 * maar één maand geldig — zie `werving-selectie-introductie.md`.
 */
export const MEDICAL_EXAM_RESULTS = [
  { value: 'fit', label: 'Geschikt' },
  { value: 'unfit', label: 'Afgekeurd' },
  { value: 'pending', label: 'Uitslag volgt' },
] as const

export interface MedicalExamRow {
  id: string
  result: string
  examinedOn: string
  validUntil: string | null
  isEmergency: boolean
  providerName: string | null
  notes: string | null
}
