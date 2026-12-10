/**
 * form-answers.ts
 * WAT:    Server-hulpfuncties voor eigen formuliervragen: vragen lezen, antwoorden opslaan en lezen.
 * WAAROM: Geen 'use server' — dit zijn interne functies, geen aanroepbare acties. Ontbreekt de tabel
 *         (migratie nog niet gedraaid) of de database, dan geven ze lege resultaten terug i.p.v. te crashen.
 */

import { and, asc, eq } from 'drizzle-orm'
import { db, DB_MODE } from '@/lib/db'
import { formAnswers, formQuestions } from '../../drizzle/schema'
import type { FormQuestion } from '@/lib/form-questions'

export async function listFormQuestions(form: string, activeOnly = true): Promise<FormQuestion[]> {
  if (DB_MODE === 'demo') return []
  try {
    return await db
      .select()
      .from(formQuestions)
      .where(activeOnly ? and(eq(formQuestions.form, form), eq(formQuestions.active, true)) : eq(formQuestions.form, form))
      .orderBy(asc(formQuestions.stepOrder), asc(formQuestions.createdAt))
  } catch {
    return []
  }
}

/** Leest `cq_<vraag-id>`-velden uit een FormData. */
export function answersFromFormData(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of formData.entries()) {
    if (key.startsWith('cq_') && typeof value === 'string') out[key.slice(3)] = value.trim().slice(0, 2000)
  }
  return out
}

export async function saveFormAnswers(
  entityType: 'application' | 'vacancy_request',
  entityId: string,
  questions: FormQuestion[],
  answers: Record<string, string>
): Promise<void> {
  const rows = questions
    .map((q) => ({ q, value: (answers[q.id] ?? '').trim().slice(0, 2000) }))
    .filter(({ value }) => value.length > 0)
    .map(({ q, value }) => ({ entityType, entityId, questionId: q.id, label: q.label, value }))
  if (rows.length === 0) return
  try {
    await db.insert(formAnswers).values(rows)
  } catch (error) {
    console.error('[form-answers.save]', error) // een mislukt extra antwoord mag de inzending niet blokkeren
  }
}

export async function listFormAnswers(entityType: 'application' | 'vacancy_request', entityId: string) {
  if (DB_MODE === 'demo') return []
  try {
    return await db
      .select({ id: formAnswers.id, label: formAnswers.label, value: formAnswers.value })
      .from(formAnswers)
      .where(and(eq(formAnswers.entityType, entityType), eq(formAnswers.entityId, entityId)))
      .orderBy(asc(formAnswers.createdAt))
  } catch {
    return []
  }
}
