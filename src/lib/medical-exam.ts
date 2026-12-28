/**
 * medical-exam.ts
 * WAT:    Zuivere regels rond de medische keuring: één maand geldig bij spoed, en wanneer een
 *         keuring als geldig telt voor het dossier en de pre-employment-lijst.
 * WAAROM: Eén plek voor server (opslaan, bewaking, dossier) en UI (waarschuwing), zonder `@/`-imports.
 */

export interface MedicalExamLike {
  result: string
  examinedOn: string
  validUntil: string | null
  isEmergency: boolean
}

/** Eén kalendermaand na een datum (JJJJ-MM-DD); 31 jan wordt 28/29 feb. */
export function addOneMonth(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const lastDayNext = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m, Math.min(d, lastDayNext))).toISOString().slice(0, 10)
}

/** Bij spoed is het certificaat maar één maand geldig (werving-selectie-introductie). */
export function exceedsEmergencyValidity(exam: Pick<MedicalExamLike, 'examinedOn' | 'validUntil' | 'isEmergency'>): boolean {
  return exam.isEmergency && exam.validUntil !== null && exam.validUntil > addOneMonth(exam.examinedOn)
}

export type MedicalExamStatus = 'valid' | 'expired' | 'unfit' | 'pending'

export function medicalExamStatus(exam: MedicalExamLike, today = new Date().toISOString().slice(0, 10)): MedicalExamStatus {
  if (exam.result === 'unfit') return 'unfit'
  if (exam.result === 'pending') return 'pending'
  if (exam.validUntil && exam.validUntil < today) return 'expired'
  return 'valid'
}
