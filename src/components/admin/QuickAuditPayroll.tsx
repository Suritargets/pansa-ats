'use client'

/**
 * QuickAuditPayroll.tsx
 * WAT:    Rijacties voor de audit-log (details bekijken, alleen lezen) en de payroll-export
 *         (extern ID per regel, batch verwijderen zolang hij nog niet is gedownload).
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { QuickEditSheet } from '@/components/admin/QuickEditSheet'
import { Field, Footer, useQuickSubmit } from '@/components/admin/QuickCrmForms'
import { deletePayrollBatch, updatePayrollItemExternalId } from '@/services/payroll'

export interface AuditLite {
  id: string
  when: string
  actor: string | null
  action: string
  entityType: string | null
  entityId: string | null
  entityHref: string | null
  metadata: string | null
}

/** Audit-regels zijn onveranderlijk: alleen details, geen bewerken of verwijderen. */
export function AuditDetail({ event }: { event: AuditLite }) {
  return (
    <QuickEditSheet icon="eye" label={`${event.action} details`} title={event.action} description={event.when}>
      {() => (
        <div className="space-y-3 text-sm">
          <div className="rounded-lg border border-border p-3">
            <p className="text-muted-foreground">Wie</p>
            <p className="font-medium break-words">{event.actor ?? '—'}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-muted-foreground">Entiteit</p>
            <p className="font-medium break-words">{event.entityType ? `${event.entityType} · ${event.entityId ?? '—'}` : '—'}</p>
            {event.entityHref && (
              <Link href={event.entityHref} className="text-xs text-primary hover:underline">
                Open dit onderdeel
              </Link>
            )}
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="mb-1 text-muted-foreground">Details</p>
            <pre className="max-h-80 overflow-auto rounded bg-muted p-2 text-xs break-words whitespace-pre-wrap">{event.metadata ?? 'Geen aanvullende gegevens.'}</pre>
          </div>
          <Link href={`/admin/settings/audit-log?action=${encodeURIComponent(event.action)}`} className="inline-block text-xs text-primary hover:underline">
            Alleen deze actie tonen
          </Link>
        </div>
      )}
    </QuickEditSheet>
  )
}

export function QuickPayrollItemEdit({ itemId, name, externalId }: { itemId: string; name: string; externalId: string | null }) {
  return (
    <QuickEditSheet label={`${name} extern ID wijzigen`} title={name} description="Extern medewerker-ID voor de payroll-export.">
      {(close) => <ItemForm itemId={itemId} externalId={externalId} onDone={close} />}
    </QuickEditSheet>
  )
}

function ItemForm({ itemId, externalId, onDone }: { itemId: string; externalId: string | null; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => updatePayrollItemExternalId(itemId, fd), onDone)
  return (
    <form action={submit} className="space-y-4">
      <Field id={`pi-ext-${itemId}`} label="Extern ID">
        <Input id={`pi-ext-${itemId}`} name="externalEmployeeId" defaultValue={externalId ?? ''} maxLength={100} />
      </Field>
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

export function PayrollBatchDelete({ id }: { id: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        title="Batch verwijderen"
        aria-label="Batch verwijderen"
        disabled={isPending}
        onClick={() => {
          if (!window.confirm('Deze batch verwijderen? Dit kan alleen zolang hij nog niet is gedownload.')) return
          setError(null)
          startTransition(async () => {
            const result = await deletePayrollBatch(id)
            if (result && !result.success) setError(result.error)
            else router.refresh()
          })
        }}
      >
        <Trash2 className="size-4" />
      </Button>
      {error && <span role="alert" className="text-xs text-destructive">{error}</span>}
    </>
  )
}
