'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createAdminVacancy } from '@/services/vacancy-postings'

const selectClass = 'h-9 w-full rounded-lg border border-input bg-background px-3 text-sm'

export function NewVacancyForm({ clients, categories }: { clients: { id: string; name: string }[]; categories: { id: string; name: string }[] }) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    startTransition(async () => {
      const result = await createAdminVacancy(formData)
      if (result?.error) setError(result.error)
    })
  }

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="nv-client">Client</Label>
        <select id="nv-client" name="clientId" required className={selectClass} defaultValue="">
          <option value="" disabled>Kies een client…</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="nv-cat">Functie</Label>
        <select id="nv-cat" name="jobCategoryId" className={selectClass} defaultValue="">
          <option value="">Diverse functies</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="nv-qty">Aantal</Label>
          <Input id="nv-qty" name="quantity" type="number" min={1} defaultValue={1} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="nv-ref">Req# / RFP-ID# (optioneel)</Label>
          <Input id="nv-ref" name="referenceNumber" maxLength={100} />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">Na aanmaken vul je op de volgende pagina de tekst, foto en publicatie in.</p>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending}>{isPending ? 'Aanmaken…' : 'Vacature aanmaken'}</Button>
        {error && <span role="alert" className="text-sm text-destructive">{error}</span>}
      </div>
    </form>
  )
}
