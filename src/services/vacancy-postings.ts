'use server'

/**
 * vacancy-postings.ts
 * WAT:    Server Actions waarmee HR vacatures aanmaakt en bewerkt (tekst, foto, publiceren).
 * WAAROM: De aanvraag van de client blijft ongemoeid; publicatiegegevens staan in vacancy_postings.
 */

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireSession } from '@/lib/auth'
import { logAuditEvent } from '@/lib/audit'
import { STAFF_ROLES } from '@/lib/roles'
import { uploadVacancyImage } from '@/lib/blob'
import { clientVacancyRequests, vacancyPostings } from '../../drizzle/schema'

const text = (v: FormDataEntryValue | null, max: number) => String(v ?? '').trim().slice(0, max) || null

export async function saveVacancyPosting(requestId: string, formData: FormData): Promise<{ error?: string }> {
  const session = await requireSession([...STAFF_ROLES])
  const [request] = await db.select({ id: clientVacancyRequests.id }).from(clientVacancyRequests).where(eq(clientVacancyRequests.id, requestId))
  if (!request) return { error: 'Vacature niet gevonden.' }

  const closing = text(formData.get('closingDate'), 10)
  if (closing && !/^\d{4}-\d{2}-\d{2}$/.test(closing)) return { error: 'Ongeldige sluitingsdatum.' }

  const values: Partial<typeof vacancyPostings.$inferInsert> = {
    title: text(formData.get('title'), 150),
    location: text(formData.get('location'), 150),
    description: text(formData.get('description'), 8000),
    requirementsText: text(formData.get('requirementsText'), 4000),
    offer: text(formData.get('offer'), 4000),
    closingDate: closing,
    published: formData.get('published') === 'on',
    updatedBy: session.userId,
    updatedAt: new Date(),
  }

  const image = formData.get('image')
  if (image instanceof File && image.size > 0) {
    try {
      values.imagePath = await uploadVacancyImage(requestId, image)
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Upload mislukt.' }
    }
  } else if (formData.get('removeImage') === 'on') {
    values.imagePath = null
  }

  await db.insert(vacancyPostings).values({ requestId, ...values }).onConflictDoUpdate({ target: vacancyPostings.requestId, set: values })
  await logAuditEvent(session, 'vacancy_posting_saved', { entityType: 'client_vacancy_request', entityId: requestId, metadata: { published: values.published } })
  revalidatePath('/admin/client-requests')
  revalidatePath(`/admin/client-requests/${requestId}`)
  revalidatePath('/vacatures')
  revalidatePath(`/vacatures/${requestId}`)
  return {}
}

/** HR plaatst zelf een vacature namens een client; status direct 'approved'. */
export async function createAdminVacancy(formData: FormData): Promise<{ error?: string }> {
  const session = await requireSession([...STAFF_ROLES])
  const clientId = String(formData.get('clientId') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(clientId)) return { error: 'Kies een client.' }
  const jobCategoryId = String(formData.get('jobCategoryId') ?? '').trim() || null
  const quantity = Math.max(1, Math.min(500, Number(formData.get('quantity') ?? 1) || 1))

  const [created] = await db
    .insert(clientVacancyRequests)
    .values({ clientId, jobCategoryId, quantity, referenceNumber: text(formData.get('referenceNumber'), 100), status: 'approved', requestedBy: session.userId })
    .returning({ id: clientVacancyRequests.id })
  await logAuditEvent(session, 'vacancy_created_by_staff', { entityType: 'client_vacancy_request', entityId: created.id })
  revalidatePath('/admin/client-requests')
  redirect(`/admin/client-requests/${created.id}`)
}
