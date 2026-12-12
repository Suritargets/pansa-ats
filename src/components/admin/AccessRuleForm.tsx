'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { AREAS, LEVEL_LABELS, ACCESS_LEVELS } from '@/lib/access-areas'
import { addAccessRule, type AccessRuleState } from '@/services/access-rules'
import { cn } from '@/lib/utils'

const selectClasses =
  'h-9 max-sm:h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

const INITIAL: AccessRuleState = { error: null }

export function AccessRuleForm({ profileId }: { profileId: string }) {
  const [state, action, pending] = useActionState(addAccessRule.bind(null, profileId), INITIAL)

  return (
    <form action={action} className="space-y-4 rounded-xl border border-border bg-card p-4">
      <h2 className="text-base font-semibold text-foreground">Regel toevoegen</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="area">Onderdeel</Label>
          <select id="area" name="area" required defaultValue="" className={cn(selectClasses)}>
            <option value="" disabled>
              Kies een onderdeel…
            </option>
            {[...new Set(AREAS.map((a) => a.group))].map((group) => (
              <optgroup key={group} label={group}>
                {AREAS.filter((a) => a.group === group).map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="level">Toegang</Label>
          <select id="level" name="level" required defaultValue="read" className={cn(selectClasses)}>
            {ACCESS_LEVELS.map((level) => (
              <option key={level} value={level}>
                {LEVEL_LABELS[level]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="validFrom">Van (datum en tijd, optioneel)</Label>
          <Input id="validFrom" name="validFrom" type="datetime-local" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="validUntil">Tot (datum en tijd, optioneel)</Label>
          <Input id="validUntil" name="validUntil" type="datetime-local" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="note">Reden (optioneel)</Label>
        <Input id="note" name="note" maxLength={300} placeholder="bv. vervanging tijdens verlof" />
      </div>
      <p className="text-xs text-muted-foreground">Tijden zijn Surinaamse tijd. Zonder van/tot geldt de regel altijd; buiten de periode geldt weer het rol-standaard.</p>
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {state.ok && !state.error && <p className="text-sm text-primary">Regel opgeslagen.</p>}
      <Button type="submit" disabled={pending}>
        {pending ? 'Opslaan…' : 'Regel toevoegen'}
      </Button>
    </form>
  )
}
