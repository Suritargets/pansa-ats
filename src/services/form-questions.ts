'use server'

/**
 * form-questions.ts
 * WAT:    Server Actions om de eigen vragen op /apply en /request-staffing te beheren (Instellingen).
 */

import { revalidatePath } from 'next/cache'
import { count, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import type { ServiceResult } from '@/lib/service-result'
import { formQuestions } from '../../drizzle/schema'

const FORMS = ['apply', 'staffing']
const TYPES = ['text', 'textarea', 'select', 'yesno', 'number', 'date']

function readFields(formData: FormData) {
  const form = String(formData.get('form') ?? '')
  const fieldType = String(formData.get('fieldType') ?? 'text')
  const options = String(formData.get('options') ?? '')
    .split('\n')
    .map((o) => o.trim().slice(0, 100))
    .filter(Boolean)
    .slice(0, 30)
  return {
    form: FORMS.includes(form) ? form : 'apply',
    label: String(formData.get('label') ?? '').trim().slice(0, 200),
    helpText: String(formData.get('helpText') ?? '').trim().slice(0, 300) || null,
    fieldType: TYPES.includes(fieldType) ? fieldType : 'text',
    options: fieldType === 'select' ? options : [],
    required: formData.get('required') === 'on',
    stepOrder: Number(formData.get('stepOrder') ?? 0) || 0,
  }
}

function refresh() {
  revalidatePath('/admin/settings/forms')
  revalidatePath('/apply')
  revalidatePath('/request-staffing')
}

export async function createFormQuestion(formData: FormData): Promise<void> {
  await requireAccess('settings', 'edit')
  const fields = readFields(formData)
  if (!fields.label) return
  if (fields.fieldType === 'select' && fields.options.length < 2) return
  const [{ total }] = await db.select({ total: count() }).from(formQuestions).where(eq(formQuestions.form, fields.form))
  if (total >= 50) return // maximaal 50 eigen vragen per formulier
  await db.insert(formQuestions).values(fields)
  refresh()
}

export async function updateFormQuestion(id: string, formData: FormData): Promise<void> {
  await requireAccess('settings', 'edit')
  const fields = readFields(formData)
  if (!fields.label) return
  if (fields.fieldType === 'select' && fields.options.length < 2) return
  await db.update(formQuestions).set(fields).where(eq(formQuestions.id, id))
  refresh()
}

export async function toggleFormQuestion(id: string, active: boolean): Promise<void> {
  await requireAccess('settings', 'edit')
  await db.update(formQuestions).set({ active }).where(eq(formQuestions.id, id))
  refresh()
}

export async function deleteFormQuestion(id: string): Promise<void> {
  await requireAccess('settings', 'edit')
  await db.delete(formQuestions).where(eq(formQuestions.id, id)) // antwoorden blijven bewaard (label-kopie)
  refresh()
}

export async function quickUpdateFormQuestion(id: string, formData: FormData): Promise<ServiceResult<null>> {
  await requireAccess('settings', 'edit')
  const fields = readFields(formData)
  if (!fields.label) return { success: false, error: 'Vul de vraag in.' }
  if (fields.fieldType === 'select' && fields.options.length < 2) return { success: false, error: 'Een keuzelijst heeft minstens twee keuzes nodig.' }
  try {
    await db.update(formQuestions).set({ ...fields, active: formData.get('active') === 'on' }).where(eq(formQuestions.id, id))
    refresh()
    return { success: true, data: null }
  } catch (error) {
    console.error('[form-questions.quick]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}

export async function quickDeleteFormQuestion(id: string): Promise<ServiceResult<null>> {
  await requireAccess('settings', 'edit')
  try {
    await db.delete(formQuestions).where(eq(formQuestions.id, id)) // antwoorden blijven bewaard (label-kopie)
    refresh()
    return { success: true, data: null }
  } catch (error) {
    console.error('[form-questions.delete]', error)
    return { success: false, error: 'Verwijderen is niet gelukt.' }
  }
}
