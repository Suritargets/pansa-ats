'use client'

/**
 * QuickCrmForms.tsx
 * WAT:    Snelle bewerkformulieren (zijpaneel in het overzicht) voor een client en een leverancier.
 */

import { useState, useTransition } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { QuickEditSheet } from '@/components/admin/QuickEditSheet'
import { quickUpdateClient, quickUpdateSupplier } from '@/services/crm-quick'
import { StatusActions } from '@/components/admin/StatusActions'
import { APPLICATION_STATUS_LABELS, type ApplicationStatus, type Client, type Supplier } from '@/types/database'
import type { ServiceResult } from '@/lib/service-result'

export const selectClasses =
  'h-8 max-sm:h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

export function useQuickSubmit(run: (formData: FormData) => Promise<ServiceResult<null>>, onDone: () => void) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  function submit(formData: FormData) {
    setError(null)
    startTransition(async () => {
      const result = await run(formData)
      if (result.success) onDone()
      else setError(result.error)
    })
  }
  return { error, isPending, submit }
}

export function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  )
}

export function Footer({ isPending, error, onCancel }: { isPending: boolean; error: string | null; onCancel: () => void }) {
  return (
    <>
      {error && (
        <Alert variant="destructive">
          <AlertDescription role="alert">{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Bezig...' : 'Opslaan'}
        </Button>
        <Button type="button" variant="outline" disabled={isPending} onClick={onCancel}>
          Annuleren
        </Button>
      </div>
    </>
  )
}

export function QuickClientForm({ client, onDone }: { client: Client; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => quickUpdateClient(client.id, fd), onDone)
  return (
    <form action={submit} className="space-y-4">
      <Field id={`qc-name-${client.id}`} label="Naam">
        <Input id={`qc-name-${client.id}`} name="name" defaultValue={client.name} required maxLength={200} />
      </Field>
      <Field id={`qc-status-${client.id}`} label="Status">
        <select id={`qc-status-${client.id}`} name="status" defaultValue={client.status} className={selectClasses}>
          <option value="prospect">Prospect</option>
          <option value="active">Actief</option>
          <option value="inactive">Inactief</option>
        </select>
      </Field>
      <Field id={`qc-industry-${client.id}`} label="Sector">
        <Input id={`qc-industry-${client.id}`} name="industry" defaultValue={client.industry ?? ''} maxLength={200} />
      </Field>
      <Field id={`qc-contact-${client.id}`} label="Contactpersoon">
        <Input id={`qc-contact-${client.id}`} name="contactName" defaultValue={client.contactName ?? ''} maxLength={200} />
      </Field>
      <Field id={`qc-phone-${client.id}`} label="Telefoon">
        <Input id={`qc-phone-${client.id}`} name="contactPhone" defaultValue={client.contactPhone ?? ''} maxLength={50} />
      </Field>
      <Field id={`qc-email-${client.id}`} label="E-mail">
        <Input id={`qc-email-${client.id}`} name="contactEmail" type="email" defaultValue={client.contactEmail ?? ''} maxLength={200} />
      </Field>
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

const SUPPLIER_KIND_OPTIONS: [Supplier['kind'], string][] = [
  ['medical', 'Medisch'],
  ['staffing', 'Uitzendbureau'],
  ['insurance', 'Verzekering'],
  ['training', 'Training'],
  ['government', 'Overheid'],
  ['other', 'Overig'],
]

export function QuickSupplierForm({ supplier, onDone }: { supplier: Supplier; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => quickUpdateSupplier(supplier.id, fd), onDone)
  return (
    <form action={submit} className="space-y-4">
      <Field id={`qs-name-${supplier.id}`} label="Naam">
        <Input id={`qs-name-${supplier.id}`} name="name" defaultValue={supplier.name} required maxLength={200} />
      </Field>
      <Field id={`qs-kind-${supplier.id}`} label="Type">
        <select id={`qs-kind-${supplier.id}`} name="kind" defaultValue={supplier.kind} className={selectClasses}>
          {SUPPLIER_KIND_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field id={`qs-contact-${supplier.id}`} label="Contactpersoon">
        <Input id={`qs-contact-${supplier.id}`} name="contactName" defaultValue={supplier.contactName ?? ''} maxLength={200} />
      </Field>
      <Field id={`qs-phone-${supplier.id}`} label="Telefoon">
        <Input id={`qs-phone-${supplier.id}`} name="contactPhone" defaultValue={supplier.contactPhone ?? ''} maxLength={50} />
      </Field>
      <Field id={`qs-email-${supplier.id}`} label="E-mail">
        <Input id={`qs-email-${supplier.id}`} name="contactEmail" type="email" defaultValue={supplier.contactEmail ?? ''} maxLength={200} />
      </Field>
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

/** Icoonknop + zijpaneel voor één rij. Staat hier (client) zodat de server-tabel geen functie als child hoeft door te geven. */
export function QuickClientEdit({ client }: { client: Client }) {
  return (
    <QuickEditSheet label={`${client.name} snel bewerken`} title={client.name} description="Snel de belangrijkste gegevens wijzigen.">
      {(close) => <QuickClientForm client={client} onDone={close} />}
    </QuickEditSheet>
  )
}

export function QuickSupplierEdit({ supplier }: { supplier: Supplier }) {
  return (
    <QuickEditSheet label={`${supplier.name} snel bewerken`} title={supplier.name} description="Snel de belangrijkste gegevens wijzigen.">
      {(close) => <QuickSupplierForm supplier={supplier} onDone={close} />}
    </QuickEditSheet>
  )
}

const FLOW: ApplicationStatus[] = ['new', 'in_review', 'shortlisted', 'interview', 'offer', 'onboarding', 'active']

/** Snelle statuswijziging vanuit het overzicht van sollicitaties (volgende/vorige stap, afwijzen, ingetrokken). */
export function QuickStatusEdit({ applicationId, name, status }: { applicationId: string; name: string; status: ApplicationStatus }) {
  const index = FLOW.indexOf(status)
  const closed = status === 'rejected' || status === 'withdrawn'
  const next = index >= 0 && index < FLOW.length - 1 ? FLOW[index + 1] : null
  const previous = index > 0 ? FLOW[index - 1] : null
  return (
    <QuickEditSheet label={`${name} snel bewerken`} title={name} description={`Huidige status: ${APPLICATION_STATUS_LABELS[status]}`}>
      {(close) => (
        <div className="space-y-4">
          {closed ? (
            <p className="text-sm text-muted-foreground">
              Deze sollicitatie is gesloten. Open het dossier om hem te heropenen.
            </p>
          ) : (
            <StatusActions applicationId={applicationId} currentStatus={status} nextStatus={next} previousStatus={previous} layout="stack" />
          )}
          <Button type="button" variant="outline" onClick={close}>
            Sluiten
          </Button>
        </div>
      )}
    </QuickEditSheet>
  )
}
