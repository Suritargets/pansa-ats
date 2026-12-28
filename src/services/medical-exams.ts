'use server'

/**
 * medical-exams.ts
 * WAT:    Server Actions om de uitslag en geldigheid van de medische keuring bij een sollicitatie
 *         vast te leggen. "Geldig tot" vult HR zelf in op basis van het certificaat (bij spoed
 *         maar één maand geldig) — de app berekent zelf geen vervaldatum.
 */

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { logAuditEvent } from '@/lib/audit'
import { MEDICAL_EXAM_RESULTS } from '@/constants/medical-exam'
import type { ServiceResult } from '@/lib/service-result'
import { medicalExaminations } from '../../drizzle/schema'

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function validDate(value: string): boolean {
  return ISO_DATE.test(value) && !Number.isNaN(Date.parse(value))
}

export async function addMedicalExam(applicationId: string, formData: FormData): Promise<ServiceResult<null>> {
  try {
    const session = await requireAccess('applications', 'edit')
    const text = (name: string) => String(formData.get(name) ?? '').trim()

    const result = text('result')
    const examinedOn = text('examinedOn')
    const validUntil = text('validUntil')

    if (!MEDICAL_EXAM_RESULTS.some((r) => r.value === result)) return { success: false, error: 'Kies een uitslag.' }
    if (!validDate(examinedOn)) return { success: false, error: 'Vul een geldige datum van keuring in.' }
    if (validUntil && !validDate(validUntil)) return { success: false, error: 'Vul een geldige "geldig tot"-datum in.' }
    if (validUntil && validUntil < examinedOn) return { success: false, error: '"Geldig tot" kan niet vóór de keuringsdatum liggen.' }

    const [row] = await db
      .insert(medicalExaminations)
      .values({
        applicationId,
        result,
        examinedOn,
        validUntil: validUntil || null,
        providerName: text('providerName').slice(0, 200) || null,
        notes: text('notes').slice(0, 2000) || null,
        recordedBy: session.userId,
      })
      .returning({ id: medicalExaminations.id })

    await logAuditEvent(session, 'medical_exam_added', {
      entityType: 'application',
      entityId: applicationId,
      metadata: { medicalExamId: row.id, result },
    })

    revalidatePath(`/admin/applications/${applicationId}`)
    revalidatePath('/admin/validity')
    return { success: true, data: null }
  } catch (error) {
    console.error('[medical-exams.addMedicalExam]', error)
    return { success: false, error: 'Medische keuring kon niet worden opgeslagen.' }
  }
}

export async function deleteMedicalExam(id: string, applicationId: string): Promise<void> {
  const session = await requireAccess('applications', 'edit')
  const deleted = await db
    .delete(medicalExaminations)
    .where(and(eq(medicalExaminations.id, id), eq(medicalExaminations.applicationId, applicationId)))
    .returning({ id: medicalExaminations.id })
  if (deleted.length === 0) return
  await logAuditEvent(session, 'medical_exam_deleted', {
    entityType: 'application',
    entityId: applicationId,
    metadata: { medicalExamId: id },
  })
  revalidatePath(`/admin/applications/${applicationId}`)
  revalidatePath('/admin/validity')
}
