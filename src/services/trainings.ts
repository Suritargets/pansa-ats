'use server'

/**
 * trainings.ts
 * WAT:    Server Actions voor trainingen (ASME/AWS/API e.d.) en voortgang per kandidaat.
 */

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireSession } from '@/lib/auth'
import { STAFF_ROLES } from '@/lib/roles'
import { logAuditEvent } from '@/lib/audit'
import { applications, candidateTrainingProgress, trainings, type TrainingProgressStatus } from '../../drizzle/schema'

export async function createTraining(formData: FormData): Promise<void> {
  await requireSession([...STAFF_ROLES])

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
  score?: number
): Promise<{ error?: string }> {
  const session = await requireSession([...STAFF_ROLES])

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
      score: score?.toString() ?? null,
      startedAt: status === 'in_progress' ? new Date() : null,
      completedAt: status === 'completed' ? new Date() : null,
    })
    .onConflictDoUpdate({
      target: [candidateTrainingProgress.applicationId, candidateTrainingProgress.trainingId],
      set: {
        status,
        score: score?.toString() ?? null,
        startedAt: status === 'in_progress' ? new Date() : undefined,
        completedAt: status === 'completed' ? new Date() : null,
      },
    })

  await logAuditEvent(session, 'training_progress_set', { entityType: 'application', entityId: applicationId, metadata: { trainingId, status } })
  revalidatePath(`/admin/applications/${applicationId}`)
  revalidatePath('/admin/trainings')
  return {}
}
