/** Assessment uit het selectieproces (uitvoering: QC- of EN-medewerker). */
export const ASSESSMENT_DISCIPLINES = [
  { value: 'welding', label: 'Welding' },
  { value: 'machining', label: 'Machining' },
  { value: 'mechanical', label: 'Mechanical' },
  { value: 'technician', label: 'Technician' },
] as const

export const ASSESSMENT_RESULTS = [
  { value: 'passed', label: 'Geslaagd' },
  { value: 'failed', label: 'Niet geslaagd' },
  { value: 'pending', label: 'Uitslag volgt' },
] as const

export interface AssessmentRow {
  id: string
  discipline: string
  result: string
  assessedOn: string
  assessorName: string
  notes: string | null
}
