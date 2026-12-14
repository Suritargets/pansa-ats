'use server'

/**
 * public-intake.ts
 * WAT:    Publieke, ongeauthenticeerde vacature-aanvraag — voor bedrijven die nog geen
 *         klantportaal-account hebben (bv. via de website of een embed).
 * WAAROM: Zoekt een bestaand client-record op contact-e-mail; anders wordt een nieuwe
 *         client aangemaakt met status 'prospect' zodat staff die later kan opwaarderen
 *         via het gewone Clienten-scherm. `requestedBy` blijft leeg (geen sessie).
 */

import { redirect } from 'next/navigation'
import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { answersFromFormData, listFormQuestions, saveFormAnswers } from '@/services/form-answers'
import { isThrottledSubmission } from '@/lib/submit-throttle'
import { validateAnswers } from '@/lib/form-questions'
import { logAuditEvent } from '@/lib/audit'
import { dispatchWebhookEvent } from '@/lib/webhooks'
import { clients, clientVacancyRequests, type JobScopeEntry } from '../../drizzle/schema'

const ALLOWED_REDIRECT_PATHS = ['/request-staffing', '/embed/vacancy-request']

function safeRedirectPath(raw: FormDataEntryValue | null): string {
  const value = String(raw ?? '')
  return ALLOWED_REDIRECT_PATHS.includes(value) ? value : '/request-staffing'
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

export async function submitPublicVacancyRequest(formData: FormData): Promise<void> {
  const companyName = String(formData.get('companyName') ?? '').trim().slice(0, 200)
  const contactName = String(formData.get('contactName') ?? '').trim().slice(0, 200)
  const contactEmail = String(formData.get('contactEmail') ?? '').trim().toLowerCase().slice(0, 200)
  const contactPhone = String(formData.get('contactPhone') ?? '').trim().slice(0, 50) || null
  const jobCategoryId = String(formData.get('jobCategoryId') ?? '').trim() || null
  const quantity = Math.min(500, Math.max(1, Math.trunc(Number(formData.get('quantity') ?? 1)) || 1))
  const notes = String(formData.get('notes') ?? '').trim().slice(0, 4000) || null
  const referenceNumber = String(formData.get('referenceNumber') ?? '').trim().slice(0, 100) || null
  const jobScope = parseJobScope(formData.get('jobScope'))
  const redirectTo = safeRedirectPath(formData.get('redirectTo'))

  // Honeypot: bots vullen het verborgen veld in; doe alsof het gelukt is zonder iets op te slaan.
  if (String(formData.get('website') ?? '').trim()) redirect(`${redirectTo}?saved=1`)
  if (await isThrottledSubmission('vacancy_request', contactEmail)) redirect(`${redirectTo}?error=1`)

  const questions = await listFormQuestions('staffing')
  const answers = answersFromFormData(formData)
  if (!companyName || !contactName || !contactEmail || validateAnswers(questions, answers)) {
    redirect(`${redirectTo}?error=1`)
  }

  // Een anonieme inzender mag nooit een aanvraag onder de naam van een bestaande client plaatsen (e-mailadressen
  // zijn niet geheim). Alleen een eerdere publieke inzending van hetzelfde bedrijf (status 'prospect', zelfde naam
  // en e-mail) wordt hergebruikt; anders ontstaat een nieuwe prospect die staff later kan koppelen of samenvoegen.
  let client = (
    await db
      .select()
      .from(clients)
      .where(and(eq(clients.contactEmail, contactEmail), eq(clients.status, 'prospect'), sql`lower(${clients.name}) = ${companyName.toLowerCase()}`))
  )[0]

  if (!client) {
    ;[client] = await db
      .insert(clients)
      .values({ name: companyName, contactName, contactEmail, contactPhone, status: 'prospect' })
      .returning()
  }

  const [request] = await db
    .insert(clientVacancyRequests)
    .values({ clientId: client.id, jobCategoryId, quantity, referenceNumber, notes, jobScope })
    .returning({ id: clientVacancyRequests.id })

  await saveFormAnswers('vacancy_request', request.id, questions, answers)

  await logAuditEvent(
    { userId: null, email: contactEmail },
    'public_vacancy_request_submitted',
    { entityType: 'client_vacancy_request', entityId: request.id, metadata: { companyName, contactEmail } }
  )

  dispatchWebhookEvent('vacancy_request.created', { requestId: request.id, clientId: client.id, companyName, quantity })

  redirect(`${redirectTo}?saved=1`)
}
