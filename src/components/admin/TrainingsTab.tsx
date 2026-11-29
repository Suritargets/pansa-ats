'use client'

/**
 * TrainingsTab.tsx
 * WAT:    Trainingen koppelen aan een sollicitatie en status/score per training bijhouden.
 * WAAROM: De catalogus (CRUD) en de globale voortgangslijst staan al op /admin/trainings; hier
 *         kiest staff per kandidaat uit die catalogus en zet de voortgang, gescoped op deze
 *         applicationId (nooit een andere sollicitatie, want de id komt uit de route, niet het form).
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { setCandidateTrainingProgress } from '@/services/trainings'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import type { CandidateTrainingProgressRow, Training, TrainingProgressStatus } from '@/types/database'

const selectClasses =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

const STATUS_LABELS: Record<TrainingProgressStatus, string> = {
  not_started: 'Nog niet gestart',
  in_progress: 'Bezig',
  completed: 'Voltooid',
  failed: 'Niet gehaald',
}

const STATUS_OPTIONS = Object.keys(STATUS_LABELS) as TrainingProgressStatus[]

type ProgressRow = CandidateTrainingProgressRow & { training: Training }

function TrainingRow({ applicationId, row }: { applicationId: string; row: ProgressRow }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [status, setStatus] = useState<TrainingProgressStatus>(row.status)
  const [score, setScore] = useState(row.score ?? '')

  function save() {
    startTransition(async () => {
      await setCandidateTrainingProgress(applicationId, row.trainingId, status, score.trim() ? Number(score) : undefined)
      router.refresh()
    })
  }

  return (
    <li className="flex flex-wrap items-end gap-3 rounded-xl bg-card px-4 py-3 ring-1 ring-foreground/8">
      <div className="min-w-[10rem] flex-1">
        <p className="text-sm font-medium text-foreground">{row.training.title}</p>
        {row.training.standard && <p className="text-xs text-muted-foreground">{row.training.standard}</p>}
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Status</Label>
        <select
          className={cn(selectClasses, 'w-48')}
          value={status}
          onChange={(e) => setStatus(e.target.value as TrainingProgressStatus)}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {STATUS_LABELS[option]}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Score</Label>
        <Input
          type="number"
          step="0.1"
          className="h-8 w-24"
          value={score}
          onChange={(e) => setScore(e.target.value)}
        />
      </div>
      <Button type="button" size="sm" disabled={isPending} onClick={save}>
        Opslaan
      </Button>
    </li>
  )
}

export function TrainingsTab({
  applicationId,
  catalog,
  progress,
}: {
  applicationId: string
  catalog: Training[]
  progress: ProgressRow[]
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [trainingId, setTrainingId] = useState('')

  const assignedIds = new Set(progress.map((p) => p.trainingId))
  const available = catalog.filter((t) => !assignedIds.has(t.id))

  function attach() {
    if (!trainingId) return
    startTransition(async () => {
      await setCandidateTrainingProgress(applicationId, trainingId, 'not_started')
      setTrainingId('')
      router.refresh()
    })
  }

  return (
    <div className="space-y-4">
      {progress.length === 0 && <p className="text-sm text-muted-foreground">Nog geen trainingen gekoppeld.</p>}
      <ul className="space-y-2">
        {progress.map((row) => (
          <TrainingRow key={row.id} applicationId={applicationId} row={row} />
        ))}
      </ul>

      {catalog.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nog geen trainingen in de catalogus — voeg ze toe via Trainingen in het menu.
        </p>
      ) : available.length === 0 ? (
        <p className="text-sm text-muted-foreground">Alle trainingen uit de catalogus zijn al gekoppeld.</p>
      ) : (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-dashed border-border p-4">
          <div className="min-w-[14rem] space-y-1">
            <Label className="text-xs text-muted-foreground">Training koppelen</Label>
            <select className={selectClasses} value={trainingId} onChange={(e) => setTrainingId(e.target.value)}>
              <option value="">Kies een training...</option>
              {available.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                  {t.standard ? ` (${t.standard})` : ''}
                </option>
              ))}
            </select>
          </div>
          <Button type="button" size="sm" disabled={isPending || !trainingId} onClick={attach}>
            Koppelen
          </Button>
        </div>
      )}
    </div>
  )
}
