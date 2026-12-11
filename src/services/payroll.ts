'use server'

/**
 * payroll.ts
 * WAT:    Server Action om een payroll-exportbatch aan te maken — verzamelt alle actief
 *         geplaatste kandidaten in een batch. Het daadwerkelijke CSV-bestand wordt
 *         gestreamd via src/app/api/export/[batchId]/route.ts, niet hier opgeslagen.
 */

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { logAuditEvent } from '@/lib/audit'
import type { ServiceResult } from '@/lib/service-result'
import { applications, payrollExportBatches, payrollExportItems } from '../../drizzle/schema'

export async function createPayrollBatch(): Promise<void> {
  const session = await requireAccess('export', 'edit')

  const activeApplications = await db.select().from(applications).where(eq(applications.status, 'active'))

  const [batch] = await db
    .insert(payrollExportBatches)
    .values({ requestedBy: session.userId, status: 'pending', fileFormat: 'csv' })
    .returning({ id: payrollExportBatches.id })

  if (activeApplications.length > 0) {
    await db.insert(payrollExportItems).values(
      activeApplications.map((app) => ({
        batchId: batch.id,
        applicationId: app.id,
      }))
    )
  }

  revalidatePath('/admin/export/payroll')
}

/** Extern medewerker-ID van één regel in een batch. Alleen zolang de batch nog niet is gedownload (geëxporteerde batches blijven zoals ze waren). */
export async function updatePayrollItemExternalId(itemId: string, formData: FormData): Promise<ServiceResult<null>> {
  const session = await requireAccess('export', 'edit')
  const value = String(formData.get('externalEmployeeId') ?? '').trim().slice(0, 100) || null
  try {
    const [row] = await db
      .select({ batchId: payrollExportItems.batchId, status: payrollExportBatches.status })
      .from(payrollExportItems)
      .innerJoin(payrollExportBatches, eq(payrollExportItems.batchId, payrollExportBatches.id))
      .where(eq(payrollExportItems.id, itemId))
    if (!row) return { success: false, error: 'Regel niet gevonden.' }
    if (row.status !== 'pending') return { success: false, error: 'Deze batch is al geëxporteerd en kan niet meer worden aangepast.' }
    await db.update(payrollExportItems).set({ externalEmployeeId: value }).where(eq(payrollExportItems.id, itemId))
    await logAuditEvent(session, 'payroll_item_updated', { entityType: 'payroll_batch', entityId: row.batchId })
    revalidatePath(`/admin/export/payroll/${row.batchId}`)
    return { success: true, data: null }
  } catch (error) {
    console.error('[payroll.item]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}

/** Een batch verwijderen kan alleen zolang hij nog niet is gedownload. */
export async function deletePayrollBatch(id: string): Promise<ServiceResult<null>> {
  const session = await requireAccess('export', 'edit')
  const [batch] = await db.select({ status: payrollExportBatches.status }).from(payrollExportBatches).where(eq(payrollExportBatches.id, id))
  if (!batch) return { success: false, error: 'Batch niet gevonden.' }
  if (batch.status !== 'pending') return { success: false, error: 'Een geëxporteerde batch blijft bewaard als registratie.' }
  try {
    await db.delete(payrollExportBatches).where(eq(payrollExportBatches.id, id))
  } catch (error) {
    console.error('[payroll.delete]', error)
    return { success: false, error: 'Verwijderen is niet gelukt.' }
  }
  await logAuditEvent(session, 'payroll_batch_deleted', { entityType: 'payroll_batch', entityId: id })
  revalidatePath('/admin/export/payroll')
  redirect('/admin/export/payroll')
}
