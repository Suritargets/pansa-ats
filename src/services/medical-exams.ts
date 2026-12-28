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
import { addOneMonth } from '@/lib/medical-exam'
import type { ServiceResult } from '@/lib/service-result'
import { medicalExaminations } from '../../drizzle/schema'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Echte kalenderdatum (JJJJ-MM-DD): 2026-02-31 wordt geweigerd. */
function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export async function addMedicalExam(applicationId: string, formData: FormData): Promise<ServiceResult<null>> {
  try {
    const session = await requireAccess('applications', 'edit')
    const text = (name: string) => String(formData.get(name) ?? '').trim()

    const result = text('result')
    const examinedOn = text('examinedOn')
    const isEmergency = formData.get('isEmergency') === 'on'
    let validUntil = text('validUntil')

    if (!UUID.test(applicationId)) return { success: false, error: 'Ongeldige sollicitatie.' }

    if (!MEDICAL_EXAM_RESULTS.some((r) => r.value === result)) return { success: false, error: 'Kies een uitslag.' }
    if (!validDate(examinedOn)) return { success: false, error: 'Vul een geldige datum van keuring in.' }
    if (validUntil && !validDate(validUntil)) return { success: false, error: 'Vul een geldige "geldig tot"-datum in.' }
    if (validUntil && validUntil < examinedOn) return { success: false, error: '"Geldig tot" kan niet vóór de keuringsdatum liggen.' }

    // Bij spoed is het certificaat één maand geldig (procesdocument): zonder opgegeven einddatum vullen we die in.
    if (isEmergency && !validUntil) validUntil = addOneMonth(examinedOn)

    const [row] = await db
      .insert(medicalExaminations)
      .values({
        applicationId,
        result,
        examinedOn,
        validUntil: validUntil || null,
        isEmergency,
        providerName: text('providerName').slice(0, 200) || null,
        notes: text('notes').slice(0, 2000) || null,
        recordedBy: session.userId,
      })
      .returning({ id: medicalExaminations.id })

    await logAuditEvent(session, 'medical_exam_added', {
      entityType: 'application',
      entityId: applicationId,
      metadata: { medicalExamId: row.id, result, isEmergency },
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
  if (!UUID.test(id) || !UUID.test(applicationId)) return
  try {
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
  } catch (error) {
    console.error('[medical-exams.deleteMedicalExam]', error)
  }
}
