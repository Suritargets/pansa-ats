/**
 * admin/settings/onboarding-steps/page.tsx
 * WAT:    Beheer van de onboarding-checklist: stappen toevoegen, aanpassen, herordenen en verwijderen.
 */

import { count } from 'drizzle-orm'
import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { db, DB_MODE } from '@/lib/db'
import { listOnboardingStepTemplates, listOptionalOnboardingStepIds } from '@/services/queries'
import { createOnboardingStep, setOnboardingStepOptional } from '@/services/onboarding-steps'
import { onboardingProgress } from '../../../../../drizzle/schema'
import { QuickOnboardingStepEdit } from '@/components/admin/QuickSettingsForms'
import { AdminShell } from '@/components/admin/AdminShell'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

async function usageByStep(): Promise<Map<string, number>> {
  if (DB_MODE === 'demo') return new Map()
  try {
    const rows = await db
      .select({ id: onboardingProgress.stepTemplateId, used: count() })
      .from(onboardingProgress)
      .groupBy(onboardingProgress.stepTemplateId)
    return new Map(rows.map((r) => [r.id, r.used]))
  } catch {
    return new Map()
  }
}

export default async function OnboardingStepsSettingsPage() {
  const session = await requireAccess('settings', 'read')
  const canEdit = atLeast((await getAccessMap(session)).settings, 'edit')
  const [steps, usage, optionalIds] = await Promise.all([listOnboardingStepTemplates(), usageByStep(), listOptionalOnboardingStepIds()])

  return (
    <AdminShell session={session}>
      <h1 className="mb-1 text-lg font-semibold text-foreground">Onboarding-stappen ({steps.length})</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        Deze checklist ziet HR bij elke kandidaat in onboarding. Pas titel, uitleg en volgorde aan, of voeg een stap toe.
        Een stap die al bij kandidaten is afgevinkt kan niet worden verwijderd, zodat hun voortgang bewaard blijft.
        Een optionele stap blijft zichtbaar in de checklist, maar telt niet mee voor de voortgang.
      </p>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <ol className="space-y-3">
          {steps.length === 0 && <li className="text-sm text-muted-foreground">Nog geen stappen.</li>}
          {steps.map((step) => {
            const used = usage.get(step.id) ?? 0
            const isOptional = optionalIds.has(step.id)
            async function toggleOptional() {
              'use server'
              await setOnboardingStepOptional(step.id, !isOptional)
            }
            return (
              <li key={step.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">{step.stepOrder}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground">
                      {step.title}
                      {isOptional && <span className="ml-2 rounded-full border border-border px-2 py-0.5 text-[11px] font-normal text-muted-foreground">Optioneel</span>}
                    </p>
                    {step.description && <p className="mt-0.5 text-sm text-muted-foreground">{step.description}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">{used > 0 ? `In gebruik bij ${used} sollicitatie(s)` : 'Nog niet gebruikt'}</p>
                    {canEdit && (
                      <form action={toggleOptional} className="mt-1">
                        <button type="submit" className="text-xs text-primary underline-offset-2 hover:underline">
                          {isOptional ? 'Verplicht maken' : 'Optioneel maken'}
                        </button>
                      </form>
                    )}
                  </div>
                  {canEdit && <QuickOnboardingStepEdit step={step} used={used} />}
                </div>
              </li>
            )
          })}
        </ol>

        {canEdit && (
          <form action={createOnboardingStep} className="h-fit space-y-4 rounded-xl border border-border bg-card p-4">
            <h2 className="text-sm font-semibold text-foreground">Stap toevoegen</h2>
            <div className="space-y-1.5">
              <Label htmlFor="new-title">Titel</Label>
              <Input id="new-title" name="title" required placeholder="bv. Veiligheidsinstructie gevolgd" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-desc">Uitleg (optioneel)</Label>
              <Textarea id="new-desc" name="description" rows={2} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-order">Volgorde</Label>
              <Input id="new-order" name="stepOrder" type="number" defaultValue={steps.length + 1} />
            </div>
            <Button type="submit">Toevoegen</Button>
          </form>
        )}
      </div>
    </AdminShell>
  )
}
