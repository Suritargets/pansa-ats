'use client'

/**
 * TrainingsTab.tsx
 * WAT:    Trainingen uit de catalogus koppelen aan deze sollicitatie en per training de status
 *         en score bijhouden.
 * WAAROM: De catalogus (CRUD) en het overzicht over alle kandidaten staan al op /admin/trainings;
 *         hier kiest staff per kandidaat uit die catalogus en zet de voortgang, altijd gescoped op
 *         deze applicationId (die komt uit de route, niet uit het formulier).
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { setCandidateTrainingProgress } from '@/services/trainings'
import type { CandidateTrainingProgressRow, Training, TrainingProgressStatus } from '@/types/database'
import { cn } from '@/lib/utils'

const selectClasses =
  'h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

const STATUS_LABELS: Record<TrainingProgressStatus, string> = {
  not_started: 'Nog niet gestart',
  in_progress: 'Bezig',
  completed: 'Voltooid',
  failed: 'Niet gehaald',
}

const STATUS_OPTIONS = Object.keys(STATUS_LABELS) as TrainingProgressStatus[]

type ProgressRow = CandidateTrainingProgressRow & { training: Training }

function ProgressRowItem({ applicationId, row }: { applicationId: string; row: ProgressRow }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [status, setStatus] = useState<TrainingProgressStatus>(row.status)
  const [score, setScore] = useState(row.score ?? '')
  const dirty = status !== row.status || score !== (row.score ?? '')

  function save() {
    const trimmed = score.trim()
    startTransition(async () => {
      await setCandidateTrainingProgress(applicationId, row.trainingId, status, trimmed ? Number(trimmed) : undefined)
      router.refresh()
    })
  }

  return (
    <li className="flex flex-wrap items-end gap-3 rounded-xl bg-card px-4 py-3 ring-1 ring-foreground/8">
      <div className="min-w-[10rem] flex-1">
        <p className="text-sm font-medium text-foreground">{row.training.title}</p>
        {row.training.standard && <p className="text-xs text-muted-foreground">{row.training.standard}</p>}
      </div>
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value as TrainingProgressStatus)}
        className={cn(selectClasses, 'w-44')}
        aria-label={`Status voor ${row.training.title}`}
      >
        {STATUS_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {STATUS_LABELS[option]}
          </option>
        ))}
      </select>
      <Input
        type="number"
        step="0.1"
        min="0"
        max="10"
        placeholder="Score"
        value={score}
        onChange={(e) => setScore(e.target.value)}
        className="h-8 w-20"
        aria-label={`Score voor ${row.training.title}`}
      />
      <Button type="button" size="sm" variant="outline" disabled={isPending || !dirty} onClick={save}>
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
  const [selected, setSelected] = useState('')
  const [isPending, startTransition] = useTransition()

  const linkedIds = new Set(progress.map((p) => p.trainingId))
  const available = catalog.filter((t) => !linkedIds.has(t.id))

  function attach() {
    if (!selected) return
    startTransition(async () => {
      await setCandidateTrainingProgress(applicationId, selected, 'not_started')
      setSelected('')
      router.refresh()
    })
  }

  return (
    <div className="space-y-4">
      {progress.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nog geen trainingen gekoppeld aan deze kandidaat.</p>
      ) : (
        <ul className="space-y-2">
          {progress.map((row) => (
            <ProgressRowItem key={row.id} applicationId={applicationId} row={row} />
          ))}
        </ul>
      )}

      {catalog.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nog geen trainingen in de catalogus — voeg ze toe via{' '}
          <a href="/admin/trainings" className="underline">
            Trainingen
          </a>{' '}
          in het menu.
        </p>
      ) : available.length === 0 ? (
        <p className="text-sm text-muted-foreground">Alle trainingen uit de catalogus zijn al gekoppeld.</p>
      ) : (
        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-border p-4">
          <select value={selected} onChange={(e) => setSelected(e.target.value)} className={cn(selectClasses, 'min-w-[14rem] flex-1')}>
            <option value="">Kies een training...</option>
            {available.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
                {t.standard ? ` (${t.standard})` : ''}
              </option>
            ))}
          </select>
          <Button type="button" size="sm" disabled={!selected || isPending} onClick={attach}>
            Koppelen
          </Button>
        </div>
      )}
    </div>
  )
}
