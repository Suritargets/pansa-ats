'use client'

/**
 * CandidateTrainings.tsx
 * WAT:    Trainingen toewijzen aan een sollicitatie en status/score bijhouden, zichtbaar op de
 *         Trainingen-tab van de sollicitatie-detailpagina.
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { setCandidateTrainingProgress } from '@/services/trainings'
import type { CandidateTrainingProgressRow, Training, TrainingProgressStatus } from '@/types/database'
import { cn } from '@/lib/utils'

const STATUS_LABELS: Record<TrainingProgressStatus, string> = {
  not_started: 'Niet gestart',
  in_progress: 'Bezig',
  completed: 'Afgerond',
  failed: 'Niet gehaald',
}

const fieldClasses =
  'h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

function TrainingProgressRowItem({
  applicationId,
  row,
}: {
  applicationId: string
  row: CandidateTrainingProgressRow & { training: Training }
}) {
  const router = useRouter()
  const [status, setStatus] = useState<TrainingProgressStatus>(row.status)
  const [score, setScore] = useState(row.score ?? '')
  const [isPending, startTransition] = useTransition()

  function save() {
    startTransition(async () => {
      await setCandidateTrainingProgress(applicationId, row.trainingId, status, score.trim() ? Number(score) : undefined)
      router.refresh()
    })
  }

  return (
    <li className="flex flex-wrap items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
      <div className="min-w-[10rem] flex-1">
        <p className="font-medium text-foreground">{row.training.title}</p>
        {row.training.standard && <p className="text-xs text-muted-foreground">{row.training.standard}</p>}
      </div>
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value as TrainingProgressStatus)}
        className={cn(fieldClasses, 'w-36')}
      >
        {Object.entries(STATUS_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <input
        type="number"
        min={0}
        max={100}
        placeholder="score"
        value={score}
        onChange={(e) => setScore(e.target.value)}
        className={cn(fieldClasses, 'w-20')}
      />
      <Button variant="outline" size="sm" disabled={isPending} onClick={save}>
        Opslaan
      </Button>
    </li>
  )
}

export function CandidateTrainings({
  applicationId,
  trainings,
  progress,
}: {
  applicationId: string
  trainings: Training[]
  progress: (CandidateTrainingProgressRow & { training: Training })[]
}) {
  const router = useRouter()
  const [selected, setSelected] = useState('')
  const [isPending, startTransition] = useTransition()

  const assignedIds = new Set(progress.map((p) => p.trainingId))
  const availableTrainings = trainings.filter((t) => !assignedIds.has(t.id))

  function assign() {
    if (!selected) return
    startTransition(async () => {
      await setCandidateTrainingProgress(applicationId, selected, 'not_started')
      setSelected('')
      router.refresh()
    })
  }

  return (
    <div className="space-y-3">
      {progress.length === 0 && <p className="text-sm text-muted-foreground">Nog geen trainingen toegewezen.</p>}
      <ul className="space-y-2">
        {progress.map((row) => (
          <TrainingProgressRowItem key={row.id} applicationId={applicationId} row={row} />
        ))}
      </ul>
      {trainings.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nog geen trainingen in de catalogus. Voeg trainingen toe via{' '}
          <a href="/admin/trainings" className="underline">
            Trainingen
          </a>
          .
        </p>
      ) : availableTrainings.length > 0 ? (
        <div className="flex gap-2">
          <select value={selected} onChange={(e) => setSelected(e.target.value)} className={cn(fieldClasses, 'flex-1')}>
            <option value="">Kies een training...</option>
            {availableTrainings.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
          <Button disabled={!selected || isPending} onClick={assign}>
            Toewijzen
          </Button>
        </div>
      ) : null}
    </div>
  )
}
