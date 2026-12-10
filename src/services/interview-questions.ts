'use server'

/**
 * interview-questions.ts
 * WAT:    Server Actions voor de beheerbare interviewvragen-bank — alleen super_admin.
 * WAAROM: Deze vragen sturen vandaag InterviewForm.tsx aan; later ook de geplande
 *         sollicitatie-chatwidget op de publieke website (zie DEVLOG).
 */

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { interviewQuestions, type InterviewType } from '../../drizzle/schema'

function readFields(formData: FormData) {
  return {
    type: (String(formData.get('type') ?? 'general') as InterviewType) || 'general',
    category: String(formData.get('category') ?? '').trim() || null,
    text: String(formData.get('text') ?? '').trim(),
    scored: formData.get('scored') === 'on',
    stepOrder: Number(formData.get('stepOrder') ?? 0) || 0,
  }
}

export async function createInterviewQuestion(formData: FormData): Promise<void> {
  await requireAccess('settings', 'edit')
  await db.insert(interviewQuestions).values(readFields(formData))
  revalidatePath('/admin/settings/interview-questions')
}

export async function updateInterviewQuestion(id: string, formData: FormData): Promise<void> {
  await requireAccess('settings', 'edit')
  await db.update(interviewQuestions).set(readFields(formData)).where(eq(interviewQuestions.id, id))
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
