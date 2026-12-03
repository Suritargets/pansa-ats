'use client'

/**
 * CandidateTrainings.tsx
 * WAT:    Trainingen uit de catalogus koppelen aan deze sollicitatie en status/score per
 *         training bijhouden.
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { removeCandidateTrainingProgress, setCandidateTrainingProgress } from '@/services/trainings'
import type { CandidateTrainingProgressRow, Training, TrainingProgressStatus } from '@/types/database'
import { cn } from '@/lib/utils'

const STATUS_LABELS: Record<TrainingProgressStatus, string> = {
  not_started: 'Nog niet gestart',
  in_progress: 'Bezig',
  completed: 'Voltooid',
  failed: 'Niet gehaald',
}

const STATUS_VARIANT: Record<TrainingProgressStatus, 'outline' | 'default' | 'destructive'> = {
  not_started: 'outline',
  in_progress: 'outline',
  completed: 'default',
  failed: 'destructive',
}

const selectClasses =
  'h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

function parseScore(raw: string): number | undefined {
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  const value = Number(trimmed)
  return Number.isNaN(value) ? undefined : value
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
  const [isPending, startTransition] = useTransition()
  const [newTrainingId, setNewTrainingId] = useState('')
  const [newStatus, setNewStatus] = useState<TrainingProgressStatus>('not_started')
  const [newScore, setNewScore] = useState('')

  const attachedIds = new Set(progress.map((p) => p.trainingId))
  const availableTrainings = trainings.filter((t) => !attachedIds.has(t.id))

  function update(trainingId: string, status: TrainingProgressStatus, scoreRaw: string) {
    startTransition(async () => {
      await setCandidateTrainingProgress(applicationId, trainingId, status, parseScore(scoreRaw))
      router.refresh()
    })
  }

  function remove(trainingId: string) {
    startTransition(async () => {
      await removeCandidateTrainingProgress(applicationId, trainingId)
      router.refresh()
    })
  }

  function attach() {
    if (!newTrainingId) return
    startTransition(async () => {
      await setCandidateTrainingProgress(applicationId, newTrainingId, newStatus, parseScore(newScore))
      setNewTrainingId('')
      setNewStatus('not_started')
      setNewScore('')
      router.refresh()
    })
  }

  return (
    <div className="space-y-3">
      {progress.length === 0 && <p className="text-sm text-muted-foreground">Nog geen trainingen gekoppeld.</p>}
      <ul className="space-y-2">
        {progress.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm">
            <div className="min-w-[10rem] flex-1">
              <p className="font-medium text-foreground">{p.training.title}</p>
              {p.training.standard && <p className="text-xs text-muted-foreground">{p.training.standard}</p>}
            </div>
            <select
              defaultValue={p.status}
              disabled={isPending}
              onChange={(e) => update(p.trainingId, e.target.value as TrainingProgressStatus, p.score ?? '')}
              className={selectClasses}
            >
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <Input
              type="number"
              step="0.1"
              defaultValue={p.score ?? ''}
              disabled={isPending}
              onBlur={(e) => update(p.trainingId, p.status, e.target.value)}
              className="h-8 w-20"
              placeholder="score"
            />
            <Badge variant={STATUS_VARIANT[p.status]}>{STATUS_LABELS[p.status]}</Badge>
            <Button variant="ghost" size="sm" disabled={isPending} onClick={() => remove(p.trainingId)}>
              Verwijderen
            </Button>
          </li>
        ))}
      </ul>

      {availableTrainings.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <select value={newTrainingId} onChange={(e) => setNewTrainingId(e.target.value)} className={cn(selectClasses, 'flex-1')}>
            <option value="">Kies een training...</option>
            {availableTrainings.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
          <select value={newStatus} onChange={(e) => setNewStatus(e.target.value as TrainingProgressStatus)} className={selectClasses}>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <Input
            type="number"
            step="0.1"
            value={newScore}
            onChange={(e) => setNewScore(e.target.value)}
            className="h-8 w-20"
            placeholder="score"
          />
          <Button disabled={!newTrainingId || isPending} onClick={attach}>
            Koppelen
          </Button>
        </div>
      ) : (
        trainings.length === 0 && (
          <p className="text-xs text-muted-foreground">
            Nog geen trainingen in de catalogus — voeg er een toe via Trainingen in het menu.
          </p>
        )
      )}
    </div>
  )
}
