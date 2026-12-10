'use client'

/**
 * WerkwijzeEditors.tsx
 * WAT:    Bewerkknoppen voor de tabellen op de Werkwijze-pagina: rij snel bewerken (zijpaneel), verwijderen, toevoegen en terug naar standaard.
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { QuickEditSheet } from '@/components/admin/QuickEditSheet'
import { Field, Footer, useQuickSubmit } from '@/components/admin/QuickCrmForms'
import { addWerkwijzeRow, deleteWerkwijzeRow, resetWerkwijzeSection, updateWerkwijzeRow } from '@/services/werkwijze'

function Fields({ head, cells, k }: { head: string[]; cells: string[]; k: string }) {
  return (
    <>
      {head.map((label, i) => (
        <Field key={label} id={`ww-${k}-${i}`} label={label}>
          {i === head.length - 1 ? (
            <Textarea id={`ww-${k}-${i}`} name={`cell${i}`} defaultValue={cells[i] ?? ''} rows={4} maxLength={1500} />
          ) : (
            <Input id={`ww-${k}-${i}`} name={`cell${i}`} defaultValue={cells[i] ?? ''} required={i === 0} maxLength={1500} />
          )}
        </Field>
      ))}
    </>
  )
}

export function WerkwijzeRowEdit({ section, position, head, cells }: { section: string; position: number; head: string[]; cells: string[] }) {
  return (
    <QuickEditSheet label={`${cells[0]} bewerken`} title={cells[0]} description="Wijzig de tekst van deze rij.">
      {(close) => <RowForm section={section} position={position} head={head} cells={cells} onDone={close} />}
    </QuickEditSheet>
  )
}

function RowForm({ section, position, head, cells, onDone }: { section: string; position: number; head: string[]; cells: string[]; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => updateWerkwijzeRow(section, position, fd), onDone)
  return (
    <form action={submit} className="space-y-4">
      <Fields head={head} cells={cells} k={`${section}-${position}`} />
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

export function WerkwijzeRowDelete({ section, position, name }: { section: string; position: number; name: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        title="Rij verwijderen"
        aria-label={`${name} verwijderen`}
        disabled={isPending}
        onClick={() => {
          if (!window.confirm(`Rij "${name}" verwijderen?`)) return
          setError(null)
          startTransition(async () => {
            const result = await deleteWerkwijzeRow(section, position)
            if (result.success) router.refresh()
            else setError(result.error)
          })
        }}
      >
        <Trash2 className="size-4" />
      </Button>
      {error && <span role="alert" className="text-xs text-destructive">{error}</span>}
    </>
  )
}

export function WerkwijzeAddRow({ section, head }: { section: string; head: string[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const { error, isPending, submit } = useQuickSubmit(
    (fd) => addWerkwijzeRow(section, fd),
    () => {
      setOpen(false)
      router.refresh()
    }
  )
  if (!open)
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus className="size-4" />
        Rij toevoegen
      </Button>
    )
  return (
    <form action={submit} className="max-w-xl space-y-4 rounded-xl border border-border bg-card p-4">
      <Fields head={head} cells={[]} k={`${section}-new`} />
      <Footer isPending={isPending} error={error} onCancel={() => setOpen(false)} />
    </form>
  )
}

export function WerkwijzeReset({ section }: { section: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={isPending}
      onClick={() => {
        if (!window.confirm('Alle aanpassingen in deze tabel weggooien en terug naar de standaardtekst?')) return
        startTransition(async () => {
          await resetWerkwijzeSection(section)
          router.refresh()
        })
      }}
    >
      Terug naar standaard
    </Button>
  )
}
