'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { createVacancyRequest } from '@/services/client-portal'
import type { JobCategory, JobScopeEntry } from '@/types/database'
import { cn } from '@/lib/utils'
import { portalT, type PortalLang } from '@/lib/portal-i18n'

const selectClasses =
  'h-8 max-sm:h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

export function VacancyRequestForm({
  jobCategories,
  scopeCategories,
  saved,
  lang = 'nl',
}: {
  jobCategories: JobCategory[]
  scopeCategories: string[]
  saved?: boolean
  lang?: PortalLang
}) {
  const t = portalT(lang)
  const [jobScope, setJobScope] = useState<JobScopeEntry[]>([])

  function addRow() {
    setJobScope((rows) => [...rows, { category: scopeCategories[0] ?? '', requirement: '' }])
  }

  function removeRow(index: number) {
    setJobScope((rows) => rows.filter((_, i) => i !== index))
  }

  function updateRow(index: number, patch: Partial<JobScopeEntry>) {
    setJobScope((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  return (
    <form action={createVacancyRequest} className="max-w-lg space-y-4">
      {saved && (
        <Alert>
          <AlertDescription>{t.formSent}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="jobCategoryId">{t.fFunction}</Label>
        <select id="jobCategoryId" name="jobCategoryId" className={cn(selectClasses)} defaultValue="">
          <option value="">{t.fPickFunction}</option>
          {jobCategories.map((jc) => (
            <option key={jc.id} value={jc.id}>
              {jc.name}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="referenceNumber">{t.fReference}</Label>
        <Input id="referenceNumber" name="referenceNumber" placeholder={t.fReferencePh} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="quantity">{t.fQuantity}</Label>
        <Input id="quantity" name="quantity" type="number" min={1} defaultValue={1} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="notes">{t.fNotes}</Label>
        <Textarea id="notes" name="notes" placeholder={t.fNotesPh} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>{t.fScope}</Label>
          <Button type="button" variant="outline" size="sm" onClick={addRow}>
            <Plus className="size-4" />
            {t.fAddReq}
          </Button>
        </div>
        {jobScope.length === 0 && (
          <p className="text-xs text-muted-foreground">
            {t.fScopeHint}
          </p>
        )}
        {jobScope.map((row, i) => (
          <div key={i} className="flex items-start gap-2 rounded-lg border border-border p-2">
            <select
              className={cn(selectClasses, 'w-40 shrink-0')}
              value={row.category}
              onChange={(e) => updateRow(i, { category: e.target.value })}
            >
              {scopeCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <Textarea
              value={row.requirement}
              onChange={(e) => updateRow(i, { requirement: e.target.value })}
              placeholder={t.fReqPh}
              className="min-h-8 flex-1"
            />
            <Button type="button" variant="ghost" size="icon" onClick={() => removeRow(i)}>
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        <input type="hidden" name="jobScope" value={JSON.stringify(jobScope)} readOnly />
      </div>

      <Button type="submit">{t.fSubmit}</Button>
    </form>
  )
}
