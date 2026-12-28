'use client'

/**
 * MedicalExam.tsx
 * WAT:    Lijst en invoerformulier voor de medische keuring (uitslag, keuringsdatum en "geldig
 *         tot") van één sollicitatie.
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
import { Badge } from '@/components/ui/badge'
import { addMedicalExam, deleteMedicalExam } from '@/services/medical-exams'
import { MEDICAL_EXAM_RESULTS, type MedicalExamRow } from '@/constants/medical-exam'
import { exceedsEmergencyValidity } from '@/lib/medical-exam'
import { formatDate } from '@/lib/utils'

const SELECT_CLASS =
  'h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-8 md:text-sm dark:bg-input/30'

const labelOf = (value: string) => MEDICAL_EXAM_RESULTS.find((r) => r.value === value)?.label ?? value

function isExpired(validUntil: string | null): boolean {
  if (!validUntil) return false
  return validUntil < new Date().toISOString().slice(0, 10)
}

export function MedicalExamList({ items, applicationId, canEdit }: { items: MedicalExamRow[]; applicationId: string; canEdit: boolean }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  if (items.length === 0) return <p className="text-sm text-muted-foreground">Nog geen medische keuring vastgelegd.</p>

  function remove(id: string) {
    if (!window.confirm('Deze medische keuring verwijderen?')) return
    startTransition(async () => {
      await deleteMedicalExam(id, applicationId)
      router.refresh()
    })
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <Card key={item.id}>
          <CardContent className="flex items-start justify-between gap-3">
            <div className="text-sm">
              <p className="flex items-center gap-2 font-medium text-foreground">
                {labelOf(item.result)}
                {item.isEmergency && <Badge variant="secondary">Spoed</Badge>}
                {isExpired(item.validUntil) && <Badge variant="destructive">Verlopen</Badge>}
              </p>
              <p className="text-xs text-muted-foreground">
                Gekeurd op {formatDate(item.examinedOn)}
                {item.validUntil && <> · geldig tot {formatDate(item.validUntil)}</>}
                {item.providerName && <> · {item.providerName}</>}
              </p>
              {exceedsEmergencyValidity(item) && (
                <p className="mt-1 text-xs text-amber-700">Bij spoed is het certificaat één maand geldig — controleer deze datum.</p>
              )}
              {item.notes && <p className="mt-2 whitespace-pre-wrap text-foreground">{item.notes}</p>}
            </div>
            {canEdit && (
              <Button type="button" variant="ghost" size="icon-sm" disabled={isPending} onClick={() => remove(item.id)} title="Verwijderen" aria-label="Medische keuring verwijderen">
                <Trash2 className="size-4" />
              </Button>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export function MedicalExamForm({ applicationId }: { applicationId: string }) {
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
      const result = await addMedicalExam(applicationId, data)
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
        <h3 className="text-sm font-semibold text-foreground">Nieuwe medische keuring</h3>
        <p className="text-xs text-muted-foreground">
          &ldquo;Geldig tot&rdquo; staat op het certificaat. Bij spoed is het maar één maand geldig: laat het veld leeg en we vullen één maand na de keuring in.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="medical-result">Uitslag</Label>
          <select id="medical-result" name="result" required defaultValue="" className={SELECT_CLASS}>
            <option value="" disabled>Kies...</option>
            {MEDICAL_EXAM_RESULTS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="medical-provider">Kliniek / arts</Label>
          <Input id="medical-provider" name="providerName" maxLength={200} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="medical-examinedOn">Datum keuring</Label>
          <Input id="medical-examinedOn" name="examinedOn" type="date" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="medical-validUntil">Geldig tot</Label>
          <Input id="medical-validUntil" name="validUntil" type="date" />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isEmergency" className="size-4" />
        Spoed (certificaat één maand geldig)
      </label>

      <div className="space-y-1.5">
        <Label htmlFor="medical-notes">Toelichting</Label>
        <Textarea id="medical-notes" name="notes" maxLength={2000} />
      </div>

      <Button type="submit" disabled={isPending}>{isPending ? 'Bezig...' : 'Medische keuring opslaan'}</Button>
    </form>
  )
}
