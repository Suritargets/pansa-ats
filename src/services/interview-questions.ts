'use server'

/**
 * interview-questions.ts
 * WAT:    Server Actions voor de beheerbare interviewvragen-bank — vereist toegang 'bewerken' op Instellingen.
 * WAAROM: Deze vragen sturen vandaag InterviewForm.tsx aan; later ook de geplande
 *         sollicitatie-chatwidget op de publieke website (zie DEVLOG).
 */

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { interviewQuestions, type InterviewType } from '../../drizzle/schema'

const INTERVIEW_TYPES: InterviewType[] = ['general', 'work_experience', 'client', 'medical', 'second_terms']

function readFields(formData: FormData) {
  const type = String(formData.get('type') ?? 'general') as InterviewType
  return {
    type: INTERVIEW_TYPES.includes(type) ? type : 'general',
    category: String(formData.get('category') ?? '').trim().slice(0, 100) || null,
    text: String(formData.get('text') ?? '').trim().slice(0, 500),
    scored: formData.get('scored') === 'on',
    stepOrder: Math.min(1000, Math.max(0, Math.trunc(Number(formData.get('stepOrder') ?? 0)) || 0)),
  }
}

export async function createInterviewQuestion(formData: FormData): Promise<void> {
  await requireAccess('settings', 'edit')
  const fields = readFields(formData)
  if (!fields.text) return
  await db.insert(interviewQuestions).values(fields)
  revalidatePath('/admin/settings/interview-questions')
}

export async function updateInterviewQuestion(id: string, formData: FormData): Promise<void> {
  await requireAccess('settings', 'edit')
  const fields = readFields(formData)
  if (!fields.text) return
  await db.update(interviewQuestions).set(fields).where(eq(interviewQuestions.id, id))
  revalidatePath('/admin/settings/interview-questions')
}

export async function toggleInterviewQuestionActive(id: string, active: boolean): Promise<void> {
  await requireAccess('settings', 'edit')
  await db.update(interviewQuestions).set({ active }).where(eq(interviewQuestions.id, id))
  revalidatePath('/admin/settings/interview-questions')
}

export async function deleteInterviewQuestion(id: string): Promise<void> {
  await requireAccess('settings', 'edit')
  await db.delete(interviewQuestions).where(eq(interviewQuestions.id, id))
  revalidatePath('/admin/settings/interview-questions')
}
