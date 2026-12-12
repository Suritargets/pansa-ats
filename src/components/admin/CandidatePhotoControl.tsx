'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Trash2 } from 'lucide-react'
import { removeCandidatePhoto, saveCandidatePhoto } from '@/services/candidate-photos'

/** Foto kiezen/vervangen of verwijderen onder de avatar in het profiel. */
export function CandidatePhotoControl({ candidateId, applicationId, hasPhoto }: { candidateId: string; applicationId: string; hasPhoto: boolean }) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const formData = new FormData()
    formData.set('photo', file)
    startTransition(async () => {
      const result = await saveCandidatePhoto(candidateId, applicationId, formData)
      setError(result.error ?? null)
      if (!result.error) router.refresh()
      if (input.current) input.current.value = ''
    })
  }

  return (
    <div className="mt-2 flex flex-col items-center gap-1 text-xs">
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id={`photo-${candidateId}`} onChange={onPick} />
      <div className="flex gap-3">
        <label htmlFor={`photo-${candidateId}`} className="flex cursor-pointer items-center gap-1 text-muted-foreground hover:text-foreground">
          <Camera className="size-3.5" />
          {isPending ? 'Bezig…' : hasPhoto ? 'Vervangen' : 'Foto toevoegen'}
        </label>
        {hasPhoto && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => { if (!window.confirm('De foto verwijderen?')) return; startTransition(async () => { await removeCandidatePhoto(candidateId, applicationId); router.refresh() }) }}
            className="flex items-center gap-1 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
            Verwijderen
          </button>
        )}
      </div>
      {error && <span role="alert" className="text-destructive">{error}</span>}
    </div>
  )
}
