/**
 * admin/settings/onboarding-steps/page.tsx
 * WAT:    Beheer van de onboarding-checklist: stappen toevoegen, aanpassen, herordenen en verwijderen.
 */

import { count } from 'drizzle-orm'
import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { db, DB_MODE } from '@/lib/db'
import { listOnboardingStepTemplates } from '@/services/queries'
import { createOnboardingStep, deleteOnboardingStep, updateOnboardingStep } from '@/services/onboarding-steps'
import { onboardingProgress } from '../../../../../drizzle/schema'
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
  const [steps, usage] = await Promise.all([listOnboardingStepTemplates(), usageByStep()])

  return (
    <AdminShell session={session}>
      <h1 className="mb-1 text-lg font-semibold text-foreground">Onboarding-stappen ({steps.length})</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        Deze checklist ziet HR bij elke kandidaat in onboarding. Pas titel, uitleg en volgorde aan, of voeg een stap toe.
        Een stap die al bij kandidaten is afgevinkt kan niet worden verwijderd, zodat hun voortgang bewaard blijft.
      </p>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <ol className="space-y-3">
          {steps.length === 0 && <li className="text-sm text-muted-foreground">Nog geen stappen.</li>}
          {steps.map((step) => {
            const used = usage.get(step.id) ?? 0
            return (
              <li key={step.id} className="rounded-xl border border-border bg-card p-4">
                <form action={updateOnboardingStep.bind(null, step.id)} className="grid gap-3 sm:grid-cols-[5rem_1fr]">
                  <div className="space-y-1.5">
                    <Label htmlFor={`o-${step.id}`}>Volgorde</Label>
                    <Input id={`o-${step.id}`} name="stepOrder" type="number" defaultValue={step.stepOrder} disabled={!canEdit} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`t-${step.id}`}>Titel</Label>
                    <Input id={`t-${step.id}`} name="title" defaultValue={step.title} required disabled={!canEdit} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor={`d-${step.id}`}>Uitleg (optioneel)</Label>
                    <Textarea id={`d-${step.id}`} name="description" rows={2} defaultValue={step.description ?? ''} disabled={!canEdit} />
                  </div>
                  {canEdit && (
                    <div className="flex items-center gap-2 sm:col-span-2">
                      <Button type="submit" size="sm">Opslaan</Button>
                      {used === 0 ? (
                        <Button type="submit" size="sm" variant="ghost" className="text-destructive" formAction={deleteOnboardingStep.bind(null, step.id)} formNoValidate>
                          Verwijderen
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">In gebruik bij {used} sollicitatie(s), niet te verwijderen.</span>
                      )}
                    </div>
                  )}
                </form>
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
