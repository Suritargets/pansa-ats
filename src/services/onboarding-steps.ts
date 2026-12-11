'use server'

/**
 * onboarding-steps.ts
 * WAT:    Server Actions om de onboarding-stappen (checklist-sjabloon) te beheren.
 * WAAROM: Eerder stonden de stappen vast in de database; nu kan HR ze zelf toevoegen, hernoemen,
 *         herordenen of verwijderen. Een stap die al door kandidaten is gebruikt kan niet
 *         worden verwijderd (de voortgang blijft dan bewaard).
 */

import { revalidatePath } from 'next/cache'
import { count, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import type { ServiceResult } from '@/lib/service-result'
import { onboardingProgress, onboardingStepTemplates } from '../../drizzle/schema'

function readFields(formData: FormData) {
  return {
    title: String(formData.get('title') ?? '').trim().slice(0, 200),
    description: String(formData.get('description') ?? '').trim().slice(0, 1000) || null,
    stepOrder: Number(formData.get('stepOrder') ?? 0) || 0,
  }
}

function refresh() {
  revalidatePath('/admin/settings/onboarding-steps')
  revalidatePath('/admin/onboarding')
}

export async function createOnboardingStep(formData: FormData): Promise<void> {
  await requireAccess('settings', 'edit')
  const fields = readFields(formData)
  if (!fields.title) return
  await db.insert(onboardingStepTemplates).values({ ...fields, companyId: null })
  refresh()
}

export async function updateOnboardingStep(id: string, formData: FormData): Promise<void> {
  await requireAccess('settings', 'edit')
  const fields = readFields(formData)
  if (!fields.title) return
  await db.update(onboardingStepTemplates).set(fields).where(eq(onboardingStepTemplates.id, id))
  refresh()
}

export async function deleteOnboardingStep(id: string): Promise<void> {
  await requireAccess('settings', 'edit')
  const [{ used }] = await db.select({ used: count() }).from(onboardingProgress).where(eq(onboardingProgress.stepTemplateId, id))
  if (used > 0) return // in gebruik: de pagina toont dit en biedt geen verwijderknop aan
  await db.delete(onboardingStepTemplates).where(eq(onboardingStepTemplates.id, id))
  refresh()
}

export async function quickUpdateOnboardingStep(id: string, formData: FormData): Promise<ServiceResult<null>> {
  await requireAccess('settings', 'edit')
  const fields = readFields(formData)
  if (!fields.title) return { success: false, error: 'Vul een titel in.' }
  try {
    await db.update(onboardingStepTemplates).set(fields).where(eq(onboardingStepTemplates.id, id))
    refresh()
    return { success: true, data: null }
  } catch (error) {
    console.error('[onboarding-steps.quick]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}

export async function quickDeleteOnboardingStep(id: string): Promise<ServiceResult<null>> {
  await requireAccess('settings', 'edit')
  try {
    const [{ used }] = await db.select({ used: count() }).from(onboardingProgress).where(eq(onboardingProgress.stepTemplateId, id))
    if (used > 0) return { success: false, error: 'Deze stap is al bij sollicitaties gebruikt en kan niet worden verwijderd.' }
    await db.delete(onboardingStepTemplates).where(eq(onboardingStepTemplates.id, id))
    refresh()
    return { success: true, data: null }
  } catch (error) {
    console.error('[onboarding-steps.delete]', error)
    return { success: false, error: 'Verwijderen is niet gelukt.' }
  }
}
