'use client'

/**
 * VacancyPostingForm.tsx
 * WAT:    Formulier waarmee HR de publieke vacaturetekst, foto, sluitingsdatum en publicatie beheert.
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { saveVacancyPosting } from '@/services/vacancy-postings'
import { EMPLOYMENT_TYPES } from '@/lib/seo'

export interface PostingDefaults {
  title: string
  location: string
  description: string
  requirementsText: string
  offer: string
  closingDate: string
  published: boolean
  hasImage: boolean
  publishFrom: string
  slug: string
  seoTitle: string
  seoDescription: string
  keywords: string
  employmentType: string
  noindex: boolean
}

export function VacancyPostingForm({ requestId, defaults }: { requestId: string; defaults: PostingDefaults }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    startTransition(async () => {
      const result = await saveVacancyPosting(requestId, formData)
      setMessage(result.error ? { ok: false, text: result.error } : { ok: true, text: 'Opgeslagen.' })
      if (!result.error) router.refresh()
    })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="vp-title">Titel op de website</Label>
          <Input id="vp-title" name="title" defaultValue={defaults.title} maxLength={150} placeholder="Leeg = functienaam" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="vp-location">Locatie</Label>
          <Input id="vp-location" name="location" defaultValue={defaults.location} maxLength={150} placeholder="Bijv. Paramaribo" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="vp-description">Functieomschrijving (publiek)</Label>
        <Textarea id="vp-description" name="description" rows={6} defaultValue={defaults.description} maxLength={8000} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="vp-requirements">Eisen (publiek, naast de functie-eisen van de client)</Label>
        <Textarea id="vp-requirements" name="requirementsText" rows={4} defaultValue={defaults.requirementsText} maxLength={4000} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="vp-offer">Wat wij bieden</Label>
        <Textarea id="vp-offer" name="offer" rows={3} defaultValue={defaults.offer} maxLength={4000} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="vp-from">Plaatsen vanaf</Label>
          <Input id="vp-from" name="publishFrom" type="date" defaultValue={defaults.publishFrom} />
          <p className="text-xs text-muted-foreground">Leeg = direct zichtbaar zodra gepubliceerd.</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="vp-closing">Plaatsen tot en met</Label>
          <Input id="vp-closing" name="closingDate" type="date" defaultValue={defaults.closingDate} />
          <p className="text-xs text-muted-foreground">Daarna verdwijnt de vacature automatisch van de website.</p>
        </div>
      </div>
      <fieldset className="space-y-4 rounded-lg border border-border p-3">
        <legend className="px-1 text-sm font-semibold">Vindbaarheid (SEO) en AI-leesbaarheid (GEO)</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="vp-seotitle">SEO-titel (30–60 tekens)</Label>
            <Input id="vp-seotitle" name="seoTitle" defaultValue={defaults.seoTitle} maxLength={70} placeholder="Leeg = titel van de vacature" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vp-slug">URL-naam</Label>
            <Input id="vp-slug" name="slug" defaultValue={defaults.slug} maxLength={80} placeholder="Leeg = automatisch uit de titel" />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="vp-seodesc">Metabeschrijving (70–160 tekens)</Label>
          <Textarea id="vp-seodesc" name="seoDescription" rows={2} defaultValue={defaults.seoDescription} maxLength={200} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="vp-keywords">Zoekwoorden (komma-gescheiden)</Label>
            <Input id="vp-keywords" name="keywords" defaultValue={defaults.keywords} maxLength={300} placeholder="lasser, Suriname, Rosebel" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vp-emp">Type dienstverband</Label>
            <select id="vp-emp" name="employmentType" defaultValue={defaults.employmentType} className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm">
              {EMPLOYMENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="noindex" defaultChecked={defaults.noindex} /> Niet laten indexeren door zoekmachines en AI (noindex)
        </label>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="vp-image">Foto (JPG, PNG of WebP, max 4 MB)</Label>
          <Input id="vp-image" name="image" type="file" accept="image/jpeg,image/png,image/webp" />
          {defaults.hasImage && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" name="removeImage" /> Huidige foto verwijderen (standaardfoto gebruiken)
            </label>
          )}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" name="published" defaultChecked={defaults.published} /> Publiceren op de website
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Opslaan…' : 'Opslaan'}
        </Button>
        {message && <span role={message.ok ? 'status' : 'alert'} className={message.ok ? 'text-sm text-green-700' : 'text-sm text-destructive'}>{message.text}</span>}
      </div>
    </form>
  )
}
