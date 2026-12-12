'use server'

/**
 * trainings.ts
 * WAT:    Server Actions voor trainingen (ASME/AWS/API e.d.) en voortgang per kandidaat.
 */

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { logAuditEvent } from '@/lib/audit'
import { redirect } from 'next/navigation'
import { applications, candidateTrainingProgress, trainings, type TrainingProgressStatus } from '../../drizzle/schema'
import type { ServiceResult } from '@/lib/service-result'

export async function createTraining(formData: FormData): Promise<void> {
  await requireAccess('trainings', 'edit')

  const durationHours = String(formData.get('durationHours') ?? '').trim()

  await db.insert(trainings).values({
    title: String(formData.get('title') ?? '').trim(),
    description: String(formData.get('description') ?? '').trim() || null,
    standard: String(formData.get('standard') ?? '').trim() || null,
    durationHours: durationHours || null,
  })

  revalidatePath('/admin/trainings')
}

export async function setCandidateTrainingProgress(
  applicationId: string,
  trainingId: string,
  status: TrainingProgressStatus,
  /** `undefined` = score niet meegegeven (laat een bestaande score ongewijzigd); `null` = score bewust wissen. */
  score?: number | null
): Promise<{ error?: string }> {
  const session = await requireAccess('trainings', 'edit')

  const [application] = await db.select({ id: applications.id }).from(applications).where(eq(applications.id, applicationId))
  if (!application) return { error: 'Sollicitatie niet gevonden.' }
  const [training] = await db.select({ id: trainings.id }).from(trainings).where(eq(trainings.id, trainingId))
  if (!training) return { error: 'Training niet gevonden.' }

  await db
    .insert(candidateTrainingProgress)
    .values({
      applicationId,
      trainingId,
      status,
      score: score == null ? null : score.toString(),
      startedAt: status === 'in_progress' ? new Date() : null,
      completedAt: status === 'completed' ? new Date() : null,
    })
    .onConflictDoUpdate({
      target: [candidateTrainingProgress.applicationId, candidateTrainingProgress.trainingId],
      set: {
        status,
        // Alleen meenemen als er echt een waarde is meegegeven — anders blijft een bestaande score staan.
        ...(score !== undefined ? { score: score === null ? null : score.toString() } : {}),
        startedAt: status === 'in_progress' ? new Date() : undefined,
        completedAt: status === 'completed' ? new Date() : null,
      },
    })

  await logAuditEvent(session, 'training_progress_set', { entityType: 'application', entityId: applicationId, metadata: { trainingId, status } })
  revalidatePath(`/admin/applications/${applicationId}`)
  revalidatePath('/admin/trainings')
  return {}
}

const clean = (fd: FormData, key: string, max: number) => String(fd.get(key) ?? '').trim().slice(0, max)

function parseHours(fd: FormData): { ok: true; value: string | null } | { ok: false } {
  const raw = clean(fd, 'durationHours', 10).replace(',', '.')
  if (!raw) return { ok: true, value: null }
  return /^\d{1,4}(\.\d{1,2})?$/.test(raw) ? { ok: true, value: raw } : { ok: false }
}

/** Snel wijzigen vanuit de catalogus: titel, standaard en duur. */
export async function quickUpdateTraining(id: string, fd: FormData): Promise<ServiceResult<null>> {
  await requireAccess('trainings', 'edit')
  const title = clean(fd, 'title', 200)
  if (!title) return { success: false, error: 'Vul een titel in.' }
  const hours = parseHours(fd)
  if (!hours.ok) return { success: false, error: 'Duur is ongeldig (bijvoorbeeld 8 of 7.5).' }
  try {
    await db.update(trainings).set({ title, standard: clean(fd, 'standard', 100) || null, durationHours: hours.value }).where(eq(trainings.id, id))
    revalidatePath('/admin/trainings')
    revalidatePath(`/admin/trainings/${id}`)
    return { success: true, data: null }
  } catch (error) {
    console.error('[trainings.quick]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}

/** Volledig wijzigen op de detailpagina (incl. omschrijving). */
export async function updateTraining(id: string, fd: FormData): Promise<ServiceResult<null>> {
  await requireAccess('trainings', 'edit')
  const title = clean(fd, 'title', 200)
  if (!title) return { success: false, error: 'Vul een titel in.' }
  const hours = parseHours(fd)
  if (!hours.ok) return { success: false, error: 'Duur is ongeldig (bijvoorbeeld 8 of 7.5).' }
  try {
    await db
      .update(trainings)
      .set({ title, standard: clean(fd, 'standard', 100) || null, durationHours: hours.value, description: clean(fd, 'description', 4000) || null })
      .where(eq(trainings.id, id))
    revalidatePath('/admin/trainings')
    revalidatePath(`/admin/trainings/${id}`)
    return { success: true, data: null }
  } catch (error) {
    console.error('[trainings.update]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}

/** Verwijderen kan alleen als er geen voortgang aan hangt; anders blijft de historie van kandidaten intact. */
export async function deleteTraining(id: string): Promise<ServiceResult<null>> {
  const session = await requireAccess('trainings', 'edit')
  const [used] = await db.select({ id: candidateTrainingProgress.id }).from(candidateTrainingProgress).where(eq(candidateTrainingProgress.trainingId, id)).limit(1)
  if (used) return { success: false, error: 'Deze training heeft voortgang van kandidaten en kan niet verwijderd worden.' }
  try {
    await db.delete(trainings).where(eq(trainings.id, id))
  } catch (error) {
    console.error('[trainings.delete]', error)
    return { success: false, error: 'Verwijderen is niet gelukt.' }
  }
  await logAuditEvent(session, 'training_deleted', { entityType: 'training', entityId: id })
  revalidatePath('/admin/trainings')
  redirect('/admin/trainings')
}
