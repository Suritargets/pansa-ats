/**
 * form-questions.ts
 * WAT:    Gedeelde types, labels en validatie voor de eigen formuliervragen (client én server).
 */

export type FormKey = 'apply' | 'staffing'
export type FieldType = 'text' | 'textarea' | 'select' | 'yesno' | 'number' | 'date'

export interface FormQuestion {
  id: string
  form: string
  label: string
  helpText: string | null
  fieldType: string
  options: string[]
  required: boolean
  active: boolean
  stepOrder: number
}

export const FORM_LABELS: Record<FormKey, string> = {
  apply: 'Sollicitatieformulier (/apply)',
  staffing: 'Personeelsaanvraag (/request-staffing)',
}

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: 'Korte tekst',
  textarea: 'Lange tekst',
  select: 'Keuzelijst',
  yesno: 'Ja / nee',
  number: 'Getal',
  date: 'Datum',
}

/** Controleert antwoorden tegen de actieve vragen. Geeft een foutmelding of null. */
export function validateAnswers(questions: FormQuestion[], answers: Record<string, string>): string | null {
  for (const q of questions) {
    const value = (answers[q.id] ?? '').trim()
    if (!value) {
      if (q.required) return `Beantwoord de vraag "${q.label}".`
      continue
    }
    if (q.fieldType === 'select' && !q.options.includes(value)) return `Kies een geldig antwoord bij "${q.label}".`
    if (q.fieldType === 'yesno' && value !== 'Ja' && value !== 'Nee') return `Kies ja of nee bij "${q.label}".`
    if (q.fieldType === 'number' && (!Number.isFinite(Number(value)) || Math.abs(Number(value)) > 1e12)) return `Vul een geldig getal in bij "${q.label}".`
    if (q.fieldType === 'date' && !(/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)))) return `Vul een geldige datum in bij "${q.label}".`
  }
  return null
}
