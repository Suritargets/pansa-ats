'use server'

/**
 * job-categories.ts
 * WAT:    Server Actions voor functiecategorieën — alleen super_admin (referentiedata die
 *         de rest van het systeem gebruikt, bv. voor filters en het sollicitatieformulier).
 */

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { jobBrancheEnum, jobCategories, jobLevelEnum, type JobBranche, type JobLevel } from '../../drizzle/schema'
import type { ServiceResult } from '@/lib/service-result'

function readFields(formData: FormData) {
  return {
    name: String(formData.get('name') ?? '').trim(),
    branche: String(formData.get('branche') ?? 'mining_operations') as JobBranche,
    level: String(formData.get('level') ?? 'operator') as JobLevel,
    active: formData.get('active') === 'on',
  }
}

export async function createJobCategory(formData: FormData): Promise<void> {
  await requireAccess('settings', 'edit')
  await db.insert(jobCategories).values(readFields(formData))
  revalidatePath('/admin/settings/job-categories')
}

export async function updateJobCategory(id: string, formData: FormData): Promise<void> {
  await requireAccess('settings', 'edit')
  await db.update(jobCategories).set(readFields(formData)).where(eq(jobCategories.id, id))
  revalidatePath('/admin/settings/job-categories')
}

export async function toggleJobCategoryActive(id: string, active: boolean): Promise<void> {
  await requireAccess('settings', 'edit')
  await db.update(jobCategories).set({ active }).where(eq(jobCategories.id, id))
  revalidatePath('/admin/settings/job-categories')
}

/** Wijzigen vanuit het overzicht (zijpaneel) met controle op naam, branche en niveau. */
export async function quickUpdateJobCategory(id: string, formData: FormData): Promise<ServiceResult<null>> {
  await requireAccess('settings', 'edit')
  const fields = readFields(formData)
  const name = fields.name.slice(0, 200)
  if (!name) return { success: false, error: 'Vul een functienaam in.' }
  if (!(jobBrancheEnum.enumValues as string[]).includes(fields.branche)) return { success: false, error: 'Kies een geldige branche.' }
  if (!(jobLevelEnum.enumValues as string[]).includes(fields.level)) return { success: false, error: 'Kies een geldig niveau.' }
  try {
    await db.update(jobCategories).set({ ...fields, name }).where(eq(jobCategories.id, id))
    revalidatePath('/admin/settings/job-categories')
    return { success: true, data: null }
  } catch (error) {
    console.error('[job-categories.quick]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}
