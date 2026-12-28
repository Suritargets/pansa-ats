'use client'

/**
 * Assessments.tsx
 * WAT:    Lijst en invoerformulier voor de assessments (Welding, Machining, Mechanical, Technician)
 *         van één sollicitatie.
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'
import { addAssessment, deleteAssessment } from '@/services/assessments'
import { ASSESSMENT_DISCIPLINES, ASSESSMENT_RESULTS, type AssessmentRow } from '@/constants/assessment'
import { formatDate } from '@/lib/utils'

const SELECT_CLASS =
  'h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-8 md:text-sm dark:bg-input/30'

const labelOf = (list: readonly { value: string; label: string }[], value: string) =>
  list.find((item) => item.value === value)?.label ?? value

export function AssessmentList({ items, applicationId, canEdit }: { items: AssessmentRow[]; applicationId: string; canEdit: boolean }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  if (items.length === 0) return <p className="text-sm text-muted-foreground">Nog geen assessment vastgelegd.</p>

  function remove(id: string) {
    if (!window.confirm('Dit assessment verwijderen?')) return
    startTransition(async () => {
      await deleteAssessment(id, applicationId)
      router.refresh()
    })
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <Card key={item.id}>
          <CardContent className="flex items-start justify-between gap-3">
            <div className="text-sm">
              <p className="font-medium text-foreground">
                {labelOf(ASSESSMENT_DISCIPLINES, item.discipline)} — {labelOf(ASSESSMENT_RESULTS, item.result)}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDate(item.assessedOn)} · afgenomen door {item.assessorName}
              </p>
              {item.notes && <p className="mt-2 whitespace-pre-wrap text-foreground">{item.notes}</p>}
            </div>
            {canEdit && (
              <Button type="button" variant="ghost" size="icon-sm" disabled={isPending} onClick={() => remove(item.id)} title="Verwijderen" aria-label="Assessment verwijderen">
                <Trash2 className="size-4" />
              </Button>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export function AssessmentForm({ applicationId }: { applicationId: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  // `key` op het formulier: na opslaan opnieuw mounten leegt alle uncontrolled velden.
  const [formKey, setFormKey] = useState(0)

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setError(null)
    startTransition(async () => {
      const result = await addAssessment(applicationId, data)
      if (!result.success) {
        setError(result.error)
        return
      }
      setFormKey((k) => k + 1)
      router.refresh()
    })
  }

  return (
    <form key={formKey} onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-card p-6">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Nieuw assessment</h3>
        <p className="text-xs text-muted-foreground">Uitgevoerd door de QC- of EN-medewerker.</p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="discipline">Onderdeel</Label>
          <select id="discipline" name="discipline" required defaultValue="" className={SELECT_CLASS}>
            <option value="" disabled>Kies...</option>
            {ASSESSMENT_DISCIPLINES.map((d) => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="result">Uitslag</Label>
          <select id="result" name="result" required defaultValue="" className={SELECT_CLASS}>
            <option value="" disabled>Kies...</option>
            {ASSESSMENT_RESULTS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="assessedOn">Datum</Label>
          <Input id="assessedOn" name="assessedOn" type="date" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="assessorName">Afgenomen door</Label>
          <Input id="assessorName" name="assessorName" required maxLength={200} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="assessment-notes">Toelichting</Label>
        <Textarea id="assessment-notes" name="notes" maxLength={2000} />
      </div>

      <Button type="submit" disabled={isPending}>{isPending ? 'Bezig...' : 'Assessment opslaan'}</Button>
    </form>
  )
}
