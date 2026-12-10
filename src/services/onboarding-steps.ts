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
