'use client'

/**
 * ApplicationTrainings.tsx
 * WAT:    Trainingen koppelen aan een sollicitatie en de voortgang bijhouden (nog niet gestart, bezig, voltooid, niet gehaald).
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { setCandidateTrainingProgress } from '@/services/trainings'
import type { TrainingProgressStatus } from '@/types/database'

const STATUS_LABELS: Record<TrainingProgressStatus, string> = {
  not_started: 'Nog niet gestart',
  in_progress: 'Bezig',
  completed: 'Voltooid',
  failed: 'Niet gehaald',
}
const STATUSES = Object.keys(STATUS_LABELS) as TrainingProgressStatus[]
const selectClass = 'h-8 rounded-lg border border-input bg-transparent px-2 text-sm'

export function ApplicationTrainings({
  applicationId,
  trainings,
  progress,
}: {
  applicationId: string
  trainings: { id: string; title: string; standard: string | null }[]
  progress: { trainingId: string; title: string; status: TrainingProgressStatus }[]
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [selected, setSelected] = useState('')
  const [error, setError] = useState<string | null>(null)

  function save(trainingId: string, status: TrainingProgressStatus) {
    startTransition(async () => {
      const result = await setCandidateTrainingProgress(applicationId, trainingId, status)
      setError(result.error ?? null)
      if (!result.error) {
        setSelected('')
        router.refresh()
      }
    })
  }

  const attachable = trainings.filter((t) => !progress.some((p) => p.trainingId === t.id))

  return (
    <div className="space-y-3">
      {progress.length === 0 && <p className="text-sm text-muted-foreground">Nog geen trainingen gekoppeld.</p>}
      <ul className="space-y-2">
        {progress.map((p) => (
          <li key={p.trainingId} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
            <span className="min-w-0 truncate">{p.title}</span>
            <select
              aria-label={`Voortgang ${p.title}`}
              value={p.status}
              disabled={isPending}
              onChange={(e) => save(p.trainingId, e.target.value as TrainingProgressStatus)}
              className={selectClass}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      {attachable.length > 0 && (
        <div className="flex gap-2">
          <select value={selected} onChange={(e) => setSelected(e.target.value)} className={`${selectClass} flex-1`} aria-label="Training kiezen">
            <option value="">Kies een training...</option>
            {attachable.map((t) => (
              <option key={t.id} value={t.id}>{t.title}{t.standard ? ` (${t.standard})` : ''}</option>
            ))}
          </select>
          <Button disabled={!selected || isPending} onClick={() => save(selected, 'not_started')}>
            Koppelen
          </Button>
        </div>
      )}
      {trainings.length === 0 && <p className="text-xs text-muted-foreground">Maak eerst trainingen aan onder Onboarding → Trainingen.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
