'use server'

/**
 * candidate-photos.ts
 * WAT:    Pasfoto van een kandidaat uploaden of verwijderen (alleen PHOTO_ROLES).
 */

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireSession } from '@/lib/auth'
import { requireAccess } from '@/lib/access'
import { logAuditEvent } from '@/lib/audit'
import { PHOTO_ROLES } from '@/lib/roles'
import { deleteStoredFile, uploadCandidatePhoto } from '@/lib/blob'
import { candidatePhotos, candidates } from '../../drizzle/schema'

export async function saveCandidatePhoto(candidateId: string, applicationId: string, formData: FormData): Promise<{ error?: string }> {
  const session = await requireSession([...PHOTO_ROLES])
  await requireAccess('candidates', 'edit')
  const [candidate] = await db.select({ id: candidates.id }).from(candidates).where(eq(candidates.id, candidateId))
  if (!candidate) return { error: 'Kandidaat niet gevonden.' }
  const file = formData.get('photo')
  if (!(file instanceof File) || file.size === 0) return { error: 'Kies een foto.' }

  const [previous] = await db.select({ path: candidatePhotos.storagePath }).from(candidatePhotos).where(eq(candidatePhotos.candidateId, candidateId))
  let path: string
  try {
    path = await uploadCandidatePhoto(candidateId, file)
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Upload mislukt.' }
  }
  await db
    .insert(candidatePhotos)
    .values({ candidateId, storagePath: path, updatedBy: session.userId })
    .onConflictDoUpdate({ target: candidatePhotos.candidateId, set: { storagePath: path, updatedBy: session.userId, updatedAt: new Date() } })
  if (previous) await deleteStoredFile(previous.path)

  await logAuditEvent(session, 'candidate_photo_saved', { entityType: 'candidate', entityId: candidateId })
  revalidatePath(`/admin/applications/${applicationId}`)
  revalidatePath('/admin/candidates')
  return {}
}

export async function removeCandidatePhoto(candidateId: string, applicationId: string): Promise<void> {
  const session = await requireSession([...PHOTO_ROLES])
  await requireAccess('candidates', 'edit')
  const [previous] = await db.select({ path: candidatePhotos.storagePath }).from(candidatePhotos).where(eq(candidatePhotos.candidateId, candidateId))
  await db.delete(candidatePhotos).where(eq(candidatePhotos.candidateId, candidateId))
  if (previous) await deleteStoredFile(previous.path)
  await logAuditEvent(session, 'candidate_photo_removed', { entityType: 'candidate', entityId: candidateId })
  revalidatePath(`/admin/applications/${applicationId}`)
  revalidatePath('/admin/candidates')
}
