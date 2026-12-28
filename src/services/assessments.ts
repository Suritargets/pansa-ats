'use server'

/**
 * assessments.ts
 * WAT:    Server Actions om de uitslag van een assessment (Welding, Machining, Mechanical,
 *         Technician) bij een sollicitatie vast te leggen, met de QC-/EN-medewerker die hem afnam.
 */

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { logAuditEvent } from '@/lib/audit'
import { ASSESSMENT_DISCIPLINES, ASSESSMENT_RESULTS } from '@/constants/assessment'
import type { ServiceResult } from '@/lib/service-result'
import { assessments } from '../../drizzle/schema'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Echte kalenderdatum (JJJJ-MM-DD): 2026-02-31 wordt geweigerd, ook al leest Date.parse die. */
function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export async function addAssessment(applicationId: string, formData: FormData): Promise<ServiceResult<null>> {
  try {
    const session = await requireAccess('applications', 'edit')
    const text = (name: string) => String(formData.get(name) ?? '').trim()

    const discipline = text('discipline')
    const result = text('result')
    const assessedOn = text('assessedOn')
    const assessorName = text('assessorName').slice(0, 200)

    if (!ASSESSMENT_DISCIPLINES.some((d) => d.value === discipline)) return { success: false, error: 'Kies een onderdeel.' }
    if (!ASSESSMENT_RESULTS.some((r) => r.value === result)) return { success: false, error: 'Kies een uitslag.' }
    if (!UUID.test(applicationId)) return { success: false, error: 'Ongeldige sollicitatie.' }
    if (!isRealDate(assessedOn)) return { success: false, error: 'Vul een geldige datum in.' }
    if (!assessorName) return { success: false, error: 'Vul in wie het assessment heeft afgenomen.' }

    const [row] = await db
      .insert(assessments)
      .values({
        applicationId,
        discipline,
        result,
        assessedOn,
        assessorName,
        notes: text('notes').slice(0, 2000) || null,
        recordedBy: session.userId,
      })
      .returning({ id: assessments.id })

    await logAuditEvent(session, 'assessment_added', {
      entityType: 'application',
      entityId: applicationId,
      metadata: { assessmentId: row.id, discipline, result },
    })

    revalidatePath(`/admin/applications/${applicationId}`)
    return { success: true, data: null }
  } catch (error) {
    console.error('[assessments.addAssessment]', error)
    return { success: false, error: 'Assessment kon niet worden opgeslagen.' }
  }
}

export async function deleteAssessment(id: string, applicationId: string): Promise<void> {
  const session = await requireAccess('applications', 'edit')
  if (!UUID.test(id) || !UUID.test(applicationId)) return
  try {
    const deleted = await db
      .delete(assessments)
      .where(and(eq(assessments.id, id), eq(assessments.applicationId, applicationId)))
      .returning({ id: assessments.id })
    if (deleted.length === 0) return
    await logAuditEvent(session, 'assessment_deleted', {
      entityType: 'application',
      entityId: applicationId,
      metadata: { assessmentId: id },
    })
    revalidatePath(`/admin/applications/${applicationId}`)
  } catch (error) {
    console.error('[assessments.deleteAssessment]', error)
  }
}
