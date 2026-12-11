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
import { requireAccess } from '@/lib/access'
import { logAuditEvent } from '@/lib/audit'
import { uploadVacancyImage } from '@/lib/blob'
import { slugify, EMPLOYMENT_TYPES } from '@/lib/seo'
import type { ServiceResult } from '@/lib/service-result'
import { clientVacancyRequests, jobCategories, vacancyPostings } from '../../drizzle/schema'

const text = (v: FormDataEntryValue | null, max: number) => String(v ?? '').trim().slice(0, max) || null

/** Snel publiceren of terugtrekken vanuit het overzicht: alleen aan/uit, startdatum en sluitingsdatum. */
export async function quickUpdateVacancyPosting(requestId: string, formData: FormData): Promise<ServiceResult<null>> {
  const session = await requireAccess('marketing', 'edit')
  if (!/^[0-9a-f-]{36}$/i.test(requestId)) return { success: false, error: 'Vacature niet gevonden.' }
  const closing = text(formData.get('closingDate'), 10)
  const from = text(formData.get('publishFrom'), 10)
  for (const d of [closing, from]) if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return { success: false, error: 'Ongeldige datum.' }
  if (closing && from && closing < from) return { success: false, error: 'De sluitingsdatum ligt voor de startdatum.' }
  const [request] = await db.select({ id: clientVacancyRequests.id }).from(clientVacancyRequests).where(eq(clientVacancyRequests.id, requestId))
  if (!request) return { success: false, error: 'Vacature niet gevonden.' }
  const values = { published: formData.get('published') === 'on', publishFrom: from, closingDate: closing, updatedBy: session.userId, updatedAt: new Date() }
  try {
    await db.insert(vacancyPostings).values({ requestId, ...values }).onConflictDoUpdate({ target: vacancyPostings.requestId, set: values })
    await logAuditEvent(session, 'vacancy_posting_saved', { entityType: 'client_vacancy_request', entityId: requestId, metadata: { published: values.published } })
  } catch (error) {
    console.error('[vacancy-postings.quick]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
  for (const path of ['/admin/marketing', `/admin/client-requests/${requestId}`, '/vacatures', '/sitemap.xml', '/llms.txt', `/vacatures/${requestId}`]) revalidatePath(path)
  return { success: true, data: null }
}

export async function saveVacancyPosting(requestId: string, formData: FormData): Promise<{ error?: string }> {
  const session = await requireAccess('marketing', 'edit')
  const [request] = await db.select({ id: clientVacancyRequests.id }).from(clientVacancyRequests).where(eq(clientVacancyRequests.id, requestId))
  if (!request) return { error: 'Vacature niet gevonden.' }

  const closing = text(formData.get('closingDate'), 10)
  const from = text(formData.get('publishFrom'), 10)
  for (const d of [closing, from]) if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return { error: 'Ongeldige datum.' }
  if (closing && from && closing < from) return { error: 'De sluitingsdatum ligt voor de startdatum.' }

  const employmentType = String(formData.get('employmentType') ?? 'FULL_TIME')
  if (!EMPLOYMENT_TYPES.some((t) => t.value === employmentType)) return { error: 'Ongeldig type dienstverband.' }

  // Leesbare URL: eigen invoer of titel; uniek binnen alle vacatures.
  const [meta] = await db
    .select({ category: jobCategories.name })
    .from(clientVacancyRequests)
    .leftJoin(jobCategories, eq(clientVacancyRequests.jobCategoryId, jobCategories.id))
    .where(eq(clientVacancyRequests.id, requestId))
  const baseSlug = slugify(String(formData.get('slug') ?? '')) || slugify(String(formData.get('title') ?? '') || meta?.category || 'vacature') || 'vacature'
  let slug = baseSlug
  for (let n = 2; n < 50; n++) {
    const [taken] = await db.select({ id: vacancyPostings.requestId }).from(vacancyPostings).where(eq(vacancyPostings.slug, slug))
    if (!taken || taken.id === requestId) break
    slug = `${baseSlug}-${n}`
  }

  const values: Partial<typeof vacancyPostings.$inferInsert> = {
    title: text(formData.get('title'), 150),
    location: text(formData.get('location'), 150),
    description: text(formData.get('description'), 8000),
    requirementsText: text(formData.get('requirementsText'), 4000),
    offer: text(formData.get('offer'), 4000),
    closingDate: closing,
    publishFrom: from,
    slug,
    seoTitle: text(formData.get('seoTitle'), 70),
    seoDescription: text(formData.get('seoDescription'), 200),
    keywords: text(formData.get('keywords'), 300),
    employmentType,
    noindex: formData.get('noindex') === 'on',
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
  revalidatePath('/sitemap.xml')
  revalidatePath('/llms.txt')
  revalidatePath(`/vacatures/${requestId}`)
  return {}
}

/** HR plaatst zelf een vacature namens een client; status direct 'approved'. */
export async function createAdminVacancy(formData: FormData): Promise<{ error?: string }> {
  const session = await requireAccess('marketing', 'edit')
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
