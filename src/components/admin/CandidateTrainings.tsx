'use client'

/**
 * CandidateTrainings.tsx
 * WAT:    Trainingen (ASME/AWS/API e.d.) toewijzen aan deze kandidaat en per toegewezen training
 *         de status doorlopen (Nog niet gestart → Bezig → Voltooid → Niet gehaald) en een score
 *         vastleggen. Zichtbaar op het tabblad Trainingen van de sollicitatie.
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Circle, CircleDashed, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { setCandidateTrainingProgress } from '@/services/trainings'
import type { CandidateTrainingProgressRow, Training, TrainingProgressStatus } from '@/types/database'

const STATUS_ORDER: TrainingProgressStatus[] = ['not_started', 'in_progress', 'completed', 'failed']

const STATUS_ICON: Record<TrainingProgressStatus, typeof Circle> = {
  not_started: Circle,
  in_progress: CircleDashed,
  completed: CheckCircle2,
  failed: XCircle,
}

const STATUS_LABELS: Record<TrainingProgressStatus, string> = {
  not_started: 'Nog niet gestart',
  in_progress: 'Bezig',
  completed: 'Voltooid',
  failed: 'Niet gehaald',
}

const selectClasses =
  'h-8 flex-1 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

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
  const [isPending, startTransition] = useTransition()
  const [selected, setSelected] = useState('')
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, string>>({})

  const assignedIds = new Set(progress.map((p) => p.trainingId))
  const assignable = trainings.filter((t) => !assignedIds.has(t.id))

  function assign() {
    if (!selected) return
    startTransition(async () => {
      await setCandidateTrainingProgress(applicationId, selected, 'not_started')
      setSelected('')
      router.refresh()
    })
  }

  function cycleStatus(trainingId: string, current: TrainingProgressStatus) {
    const next = STATUS_ORDER[(STATUS_ORDER.indexOf(current) + 1) % STATUS_ORDER.length]
    startTransition(async () => {
      await setCandidateTrainingProgress(applicationId, trainingId, next)
      router.refresh()
    })
  }

  function saveScore(trainingId: string, status: TrainingProgressStatus, draft: string) {
    startTransition(async () => {
      await setCandidateTrainingProgress(applicationId, trainingId, status, draft.trim() === '' ? null : Number(draft))
      router.refresh()
    })
  }

  return (
    <div className="space-y-3">
      {progress.length === 0 && <p className="text-sm text-muted-foreground">Nog geen trainingen toegewezen.</p>}
      <ul className="space-y-2">
        {progress.map((p) => {
          const Icon = STATUS_ICON[p.status]
          const draft = scoreDrafts[p.trainingId] ?? p.score ?? ''
          return (
            <li key={p.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm">
              <button
                type="button"
                disabled={isPending}
                onClick={() => cycleStatus(p.trainingId, p.status)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left hover:text-foreground"
              >
                <Icon
                  className={cn(
                    'size-4 shrink-0',
                    p.status === 'completed' && 'text-primary',
                    p.status === 'failed' && 'text-destructive'
                  )}
                />
                <span className="min-w-0 flex-1 truncate">
                  {p.training.title}
                  {p.training.standard && <span className="ml-1.5 text-xs text-muted-foreground">({p.training.standard})</span>}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{STATUS_LABELS[p.status]}</span>
              </button>
              <input
                type="number"
                step="0.1"
                placeholder="Score"
                value={draft}
                disabled={isPending}
                onChange={(e) => setScoreDrafts((d) => ({ ...d, [p.trainingId]: e.target.value }))}
                onBlur={(e) => {
                  if (e.target.value === (p.score ?? '')) return
                  saveScore(p.trainingId, p.status, e.target.value)
                }}
                className="h-8 w-20 shrink-0 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              />
            </li>
          )
        })}
      </ul>

      {trainings.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Nog geen trainingen in de catalogus. Voeg ze toe via het trainingenoverzicht.
        </p>
      ) : (
        assignable.length > 0 && (
          <div className="flex gap-2">
            <select value={selected} onChange={(e) => setSelected(e.target.value)} className={cn(selectClasses)}>
              <option value="">Kies een training...</option>
              {assignable.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                  {t.standard ? ` (${t.standard})` : ''}
                </option>
              ))}
            </select>
            <Button disabled={!selected || isPending} onClick={assign}>
              Toewijzen
            </Button>
          </div>
        )
      )}
    </div>
  )
}
