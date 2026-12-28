'use client'

/**
 * OnboardingChecklist.tsx
 * WAT:    Checklist van onboarding-stappen (globale templates) met status per application.
 */

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Circle, CircleDashed, CircleSlash } from 'lucide-react'
import { cn } from '@/lib/utils'
import { setOnboardingStepStatus } from '@/services/onboarding'
import type { OnboardingStepStatus, OnboardingStepTemplate } from '@/types/database'

const STATUS_ICON: Record<OnboardingStepStatus, typeof Circle> = {
  pending: Circle,
  in_progress: CircleDashed,
  done: CheckCircle2,
  skipped: CircleSlash,
}

const STATUS_LABELS: Record<OnboardingStepStatus, string> = {
  pending: 'Te doen',
  in_progress: 'Bezig',
  done: 'Gereed',
  skipped: 'Overgeslagen',
}

export interface OnboardingProgressRow {
  stepTemplateId: string
  status: OnboardingStepStatus
}

export function OnboardingChecklist({
  applicationId,
  steps,
  progress,
  optionalStepIds = [],
}: {
  applicationId: string
  steps: OnboardingStepTemplate[]
  progress: OnboardingProgressRow[]
  /** Optionele stappen: getoond met een label en niet meegeteld in de voortgang. */
  optionalStepIds?: string[]
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const statusByStep = new Map(progress.map((p) => [p.stepTemplateId, p.status]))
  const optional = new Set(optionalStepIds)
  const required = steps.filter((s) => !optional.has(s.id))
  const requiredDone = required.filter((s) => statusByStep.get(s.id) === 'done').length

  function cycle(stepId: string, current: OnboardingStepStatus) {
    const order: OnboardingStepStatus[] = ['pending', 'in_progress', 'done', 'skipped']
    const next = order[(order.indexOf(current) + 1) % order.length]
    startTransition(async () => {
      await setOnboardingStepStatus(applicationId, stepId, next)
      router.refresh()
    })
  }

  return (
    <div className="space-y-3">
    <p className="text-sm text-muted-foreground">
      {requiredDone} van {required.length} verplichte stappen gereed
      {steps.length > required.length && ` · ${steps.length - required.length} optioneel`}
    </p>
    <ul className="space-y-2">
      {steps.map((step) => {
        const status = statusByStep.get(step.id) ?? 'pending'
        const Icon = STATUS_ICON[status]
        return (
          <li key={step.id}>
            <button
              type="button"
              disabled={isPending}
              onClick={() => cycle(step.id, status)}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg border border-border px-3 py-2 text-left text-sm hover:bg-muted/50',
                status === 'done' && 'text-muted-foreground'
              )}
            >
              <Icon className={cn('size-4 shrink-0', status === 'done' && 'text-primary')} />
              <span className="flex-1">
                {step.title}
                {optional.has(step.id) && <span className="ml-2 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">Optioneel</span>}
              </span>
              <span className="text-xs text-muted-foreground">{STATUS_LABELS[status]}</span>
            </button>
          </li>
        )
      })}
    </ul>
    </div>
  )
}
