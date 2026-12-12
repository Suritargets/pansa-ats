'use server'

/**
 * client-portal.ts
 * WAT:    Server Actions voor de klantzone: profielen delen (staff), feedback en
 *         vacature-aanvragen (client).
 * WAAROM: Elke client-actie leidt de `clientId` af uit de sessie (`session.clientId`),
 *         nooit uit een form-veld of route-param — dat voorkomt dat een klant kan
 *         feedback geven op of een aanvraag doen namens een ander klantbedrijf.
 */

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { and, eq } from 'drizzle-orm'
import { PORTAL_LANGS, type PortalLang } from '@/lib/portal-i18n'
import { db } from '@/lib/db'
import { requireSession } from '@/lib/auth'
import { requireAccess } from '@/lib/access'
import { logAuditEvent } from '@/lib/audit'
import {
  clientCandidateShares,
  clientPortalSettings,
  clientVacancyRequests,
  type JobScopeEntry,
  type VacancyRequestStatus,
} from '../../drizzle/schema'
import type { ServiceResult } from '@/lib/service-result'

// --- Staff: profielen delen ---

export async function shareApplicationWithClient(applicationId: string, clientId: string, languages?: string[]): Promise<void> {
  const session = await requireAccess('clientzone', 'edit')

  // HR kiest welke talen de klantzone voor deze client toont (minstens één; standaard Nederlands + Engels).
  if (languages) {
    const picked = PORTAL_LANGS.filter((l) => languages.includes(l))
    const langs: PortalLang[] = picked.length > 0 ? picked : ['nl']
    const defaultLanguage = langs.includes('nl') ? 'nl' : langs[0]
    try {
      await db
        .insert(clientPortalSettings)
        .values({ clientId, languages: langs, defaultLanguage })
        .onConflictDoUpdate({ target: clientPortalSettings.clientId, set: { languages: langs, defaultLanguage, updatedAt: new Date() } })
    } catch {
      // Migratie 0018 nog niet toegepast: delen gaat gewoon door, de klantzone blijft dan NL + EN.
    }
  }

  await db
    .insert(clientCandidateShares)
    .values({ applicationId, clientId, sharedBy: session.userId })
    .onConflictDoNothing()

  await logAuditEvent(session, 'application_shared', { entityType: 'application', entityId: applicationId, metadata: { clientId } })
  revalidatePath(`/admin/applications/${applicationId}`)
  revalidatePath('/admin/client-shares')
}

export async function unshareApplication(shareId: string, applicationId: string): Promise<void> {
  const session = await requireAccess('clientzone', 'edit')
  await db.delete(clientCandidateShares).where(and(eq(clientCandidateShares.id, shareId), eq(clientCandidateShares.applicationId, applicationId)))
  await logAuditEvent(session, 'application_unshared', { entityType: 'application', entityId: applicationId })
  revalidatePath(`/admin/applications/${applicationId}`)
  revalidatePath('/admin/client-shares')
}

// --- Client: feedback op een gedeeld profiel ---

export async function submitClientFeedback(applicationId: string, feedback: string): Promise<void> {
  const session = await requireSession(['client'], '/client')
  if (!session.clientId) redirect('/client')

  await db
    .update(clientCandidateShares)
    .set({ clientFeedback: feedback.trim().slice(0, 4000) })
    .where(
      and(eq(clientCandidateShares.applicationId, applicationId), eq(clientCandidateShares.clientId, session.clientId))
    )

  revalidatePath(`/client/applications/${applicationId}`)
}

function parseJobScope(raw: FormDataEntryValue | null): JobScopeEntry[] {
  if (typeof raw !== 'string' || !raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((entry): entry is JobScopeEntry => typeof entry?.category === 'string' && typeof entry?.requirement === 'string')
      .filter((entry) => entry.category.trim() && entry.requirement.trim())
      .slice(0, 50)
      .map((entry) => ({ ...entry, category: entry.category.slice(0, 200), requirement: entry.requirement.slice(0, 1000) }))
  } catch {
    return []
  }
}

// --- Client: vacature-aanvraag ---

export async function createVacancyRequest(formData: FormData): Promise<void> {
  const session = await requireSession(['client'], '/client')
  if (!session.clientId) redirect('/client')

  const rawCategory = String(formData.get('jobCategoryId') ?? '').trim()
  const jobCategoryId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawCategory) ? rawCategory : null
  const quantity = Math.min(999, Math.max(1, Math.trunc(Number(formData.get('quantity') ?? 1)) || 1))
  const notes = String(formData.get('notes') ?? '').trim().slice(0, 4000) || null
  const referenceNumber = String(formData.get('referenceNumber') ?? '').trim().slice(0, 100) || null
  const jobScope = parseJobScope(formData.get('jobScope'))

  await db.insert(clientVacancyRequests).values({
    clientId: session.clientId,
    jobCategoryId,
    quantity,
    referenceNumber,
    notes,
    jobScope,
    requestedBy: session.userId,
  })

  revalidatePath('/client/requests')
  revalidatePath('/admin/client-requests')
  redirect('/client/requests?saved=1')
}

// --- Staff: vacature-aanvraag beoordelen ---

export async function updateVacancyRequestStatus(id: string, status: VacancyRequestStatus): Promise<void> {
  const session = await requireAccess('clientzone', 'edit')
  await db.update(clientVacancyRequests).set({ status }).where(eq(clientVacancyRequests.id, id))
  await logAuditEvent(session, 'vacancy_request_status_changed', { entityType: 'client_vacancy_request', entityId: id, metadata: { status } })
  revalidatePath('/admin/client-requests')
}

const VACANCY_STATUSES: VacancyRequestStatus[] = ['submitted', 'reviewing', 'approved', 'fulfilled', 'rejected']

/** Snel (status, aantal, referentie) of volledig (ook functie en notities) wijzigen vanuit het overzicht. */
export async function updateVacancyRequest(id: string, formData: FormData): Promise<ServiceResult<null>> {
  const session = await requireAccess('clientzone', 'edit')
  const status = String(formData.get('status') ?? '') as VacancyRequestStatus
  if (!VACANCY_STATUSES.includes(status)) return { success: false, error: 'Kies een geldige status.' }
  const quantity = Number.parseInt(String(formData.get('quantity') ?? ''), 10)
  if (!Number.isFinite(quantity) || quantity < 1 || quantity > 999) return { success: false, error: 'Aantal moet tussen 1 en 999 liggen.' }
  const values: Partial<typeof clientVacancyRequests.$inferInsert> = {
    status,
    quantity,
    referenceNumber: String(formData.get('referenceNumber') ?? '').trim().slice(0, 100) || null,
  }
  if (formData.has('notes')) values.notes = String(formData.get('notes') ?? '').trim().slice(0, 4000) || null
  if (formData.has('jobCategoryId')) {
    const jc = String(formData.get('jobCategoryId') ?? '').trim()
    if (jc && !/^[0-9a-f-]{36}$/i.test(jc)) return { success: false, error: 'Kies een geldige functie.' }
    values.jobCategoryId = jc || null
  }
  try {
    await db.update(clientVacancyRequests).set(values).where(eq(clientVacancyRequests.id, id))
    await logAuditEvent(session, 'vacancy_request_updated', { entityType: 'client_vacancy_request', entityId: id, metadata: { status } })
    revalidatePath('/admin/client-requests')
    revalidatePath(`/admin/client-requests/${id}`)
    return { success: true, data: null }
  } catch (error) {
    console.error('[client-portal.updateVacancyRequest]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}
