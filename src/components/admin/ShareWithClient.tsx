'use client'

/**
 * ShareWithClient.tsx
 * WAT:    Deel deze sollicitatie met een klantbedrijf (of ontdeel), zichtbaar op de Profiel-tab.
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { shareApplicationWithClient, unshareApplication } from '@/services/client-portal'
import type { Client, ClientCandidateShareRow } from '@/types/database'
import { cn } from '@/lib/utils'

const selectClasses =
  'h-8 max-sm:h-10 flex-1 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

export function ShareWithClient({
  applicationId,
  shareableClients,
  shares,
  clientLanguages,
}: {
  applicationId: string
  shareableClients: Client[]
  shares: (ClientCandidateShareRow & { client: Client })[]
  /** Toegestane klantzone-talen per client-id. */
  clientLanguages: Record<string, string[]>
}) {
  const router = useRouter()
  const [selected, setSelected] = useState('')
  const [langs, setLangs] = useState<string[]>(['nl', 'en'])
  const [isPending, startTransition] = useTransition()

  function pickClient(id: string) {
    setSelected(id)
    // Bestaande taalinstelling van deze client vooraf aanvinken.
    setLangs(clientLanguages[id] ?? ['nl', 'en'])
  }

  function toggleLang(lang: string) {
    setLangs((cur) => (cur.includes(lang) ? cur.filter((l) => l !== lang) : [...cur, lang]))
  }

  function share() {
    if (!selected || langs.length === 0) return
    startTransition(async () => {
      await shareApplicationWithClient(applicationId, selected, langs)
      setSelected('')
      router.refresh()
    })
  }

  function unshare(shareId: string) {
    startTransition(async () => {
      await unshareApplication(shareId, applicationId)
      router.refresh()
    })
  }

  return (
    <div className="space-y-3">
      {shares.length === 0 && <p className="text-sm text-muted-foreground">Nog niet gedeeld met een klant.</p>}
      <ul className="space-y-2">
        {shares.map((share) => (
          <li key={share.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
            <span>
              {share.client.name}
              <span className="ml-2 text-xs text-muted-foreground uppercase">{(clientLanguages[share.client.id] ?? ['nl', 'en']).join(' · ')}</span>
            </span>
            <Button variant="ghost" disabled={isPending} onClick={() => unshare(share.id)}>
              Ontdelen
            </Button>
          </li>
        ))}
      </ul>
      {shareableClients.length > 0 && (
        <div className="space-y-2">
        <div className="flex gap-2">
          <select value={selected} onChange={(e) => pickClient(e.target.value)} className={cn(selectClasses)}>
            <option value="">Kies een client...</option>
            {shareableClients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
          <Button disabled={!selected || langs.length === 0 || isPending} onClick={share}>
            Delen
          </Button>
        </div>
        <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <legend className="sr-only">Taal van de klantzone</legend>
          <span className="text-muted-foreground">Klantzone in:</span>
          {[['nl', 'Nederlands'], ['en', 'English']].map(([code, label]) => (
            <label key={code} className="flex items-center gap-1.5">
              <input type="checkbox" checked={langs.includes(code)} onChange={() => toggleLang(code)} /> {label}
            </label>
          ))}
          <span className="text-xs text-muted-foreground">Geldt voor alle gedeelde profielen van deze client.</span>
        </fieldset>
        </div>
      )}
    </div>
  )
}
