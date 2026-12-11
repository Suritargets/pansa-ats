'use server'

/**
 * mail-admin.ts
 * WAT:    Server Actions voor het mail-overzicht (/admin/settings/mail): opnieuw proberen en testmail.
 * WAAROM: Alleen super_admin. De testmail wordt direct verstuurd en geeft de uitkomst terug, zodat de
 *         SMTP-instellingen meteen te controleren zijn zonder naar de logs te hoeven.
 */

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { logAuditEvent } from '@/lib/audit'
import { enqueueMail, isMailConfigured, processOutbox, retryMail } from '@/lib/mail'
import { isPlausibleEmail } from '@/lib/mail-core'
import { mailOutbox } from '../../drizzle/schema'
import type { ServiceResult } from '@/lib/service-result'

export type TestMailState = { error: string | null; success?: string | null }

export async function retryMailAction(id: string): Promise<{ error: string | null }> {
  const session = await requireAccess('integrations', 'edit')
  if (!isMailConfigured()) return { error: 'SMTP is niet ingesteld. Zet SMTP_HOST en SMTP_FROM in Vercel.' }
  const queued = await retryMail(id)
  if (!queued) return { error: 'Deze mail kan niet opnieuw worden verstuurd (geen inhoud meer of al in behandeling).' }
  await logAuditEvent(session, 'mail_retried', { entityType: 'mail_outbox', entityId: id })
  revalidatePath('/admin/settings/mail')
  return { error: null }
}

export async function sendTestMail(_prev: TestMailState, formData: FormData): Promise<TestMailState> {
  const session = await requireAccess('integrations', 'edit')
  if (!isMailConfigured()) return { error: 'SMTP is niet ingesteld. Zet SMTP_HOST en SMTP_FROM in Vercel.' }

  const to = String(formData.get('to') ?? '').trim().toLowerCase()
  if (!isPlausibleEmail(to)) return { error: 'Vul een geldig e-mailadres in.' }

  const id = await enqueueMail(to, { template: 'test' }, { createdBy: session.userId })
  if (!id) return { error: 'De testmail kon niet in de wachtrij worden gezet.' }

  // Direct verwerken (naast het after()-verzoek): de claim is atomair, dus er gaat nooit twee keer iets uit.
  await processOutbox({ ids: [id] })
  const [row] = await db.select({ status: mailOutbox.status, lastError: mailOutbox.lastError }).from(mailOutbox).where(eq(mailOutbox.id, id))
  await logAuditEvent(session, 'mail_test_sent', { entityType: 'mail_outbox', entityId: id, metadata: { to } })
  revalidatePath('/admin/settings/mail')

  if (row?.status === 'sent') return { error: null, success: `Testmail verstuurd naar ${to}.` }
  return { error: `Verzenden is niet gelukt${row?.lastError ? `: ${row.lastError}` : '.'} De mail blijft in de wachtrij.` }
}

/** Verwerkt de wachtrij nu, in plaats van te wachten op de dagelijkse cron. */
export async function processQueueAction(): Promise<{ error: string | null; message?: string }> {
  const session = await requireAccess('integrations', 'edit')
  if (!isMailConfigured()) return { error: 'SMTP is niet ingesteld. Zet SMTP_HOST en SMTP_FROM in Vercel.' }
  const result = await processOutbox({ limit: 50 })
  await logAuditEvent(session, 'mail_queue_processed', { entityType: 'mail_outbox', metadata: { ...result } })
  revalidatePath('/admin/settings/mail')
  return { error: null, message: `${result.sent} verstuurd, ${result.retry} opnieuw ingepland, ${result.failed} mislukt.` }
}

/**
 * Het adres van een mislukte of overgeslagen mail corrigeren (bv. een tikfout) voor opnieuw proberen.
 * Niet voor mails met een eenmalige link: die mogen nooit naar een ander adres gaan.
 */
export async function updateMailRecipient(id: string, formData: FormData): Promise<ServiceResult<null>> {
  const session = await requireAccess('integrations', 'edit')
  const email = String(formData.get('toEmail') ?? '').trim().toLowerCase()
  if (!isPlausibleEmail(email)) return { success: false, error: 'Vul een geldig e-mailadres in.' }
  try {
    const [mail] = await db.select({ status: mailOutbox.status, sensitive: mailOutbox.sensitive }).from(mailOutbox).where(eq(mailOutbox.id, id))
    if (!mail) return { success: false, error: 'Mail niet gevonden.' }
    if (mail.sensitive) return { success: false, error: 'Het adres van een mail met een eenmalige link kan niet worden gewijzigd. Maak een nieuwe uitnodiging.' }
    if (mail.status !== 'failed' && mail.status !== 'skipped') return { success: false, error: 'Alleen een mislukte of overgeslagen mail kan worden aangepast.' }
    await db.update(mailOutbox).set({ toEmail: email }).where(eq(mailOutbox.id, id))
    await logAuditEvent(session, 'mail_recipient_changed', { entityType: 'mail_outbox', entityId: id })
    revalidatePath('/admin/settings/mail')
    return { success: true, data: null }
  } catch (error) {
    console.error('[mail-admin.recipient]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}
