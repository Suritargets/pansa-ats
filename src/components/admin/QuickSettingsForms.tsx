'use client'

/**
 * QuickSettingsForms.tsx
 * WAT:    Snel bewerken (zijpaneel) voor interviewvragen, onboarding-stappen en eigen formuliervragen,
 *         inclusief verwijderen met bevestiging.
 */

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { QuickEditSheet } from '@/components/admin/QuickEditSheet'
import { Field, Footer, selectClasses, useQuickSubmit } from '@/components/admin/QuickCrmForms'
import { quickDeleteInterviewQuestion, quickUpdateInterviewQuestion } from '@/services/interview-questions'
import { quickDeleteOnboardingStep, quickUpdateOnboardingStep } from '@/services/onboarding-steps'
import { quickDeleteFormQuestion, quickUpdateFormQuestion } from '@/services/form-questions'
import type { ServiceResult } from '@/lib/service-result'

function DeleteButton({ what, run, onDone, disabledReason }: { what: string; run: () => Promise<ServiceResult<null>>; onDone: () => void; disabledReason?: string }) {
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  return (
    <div className="border-t border-border pt-4">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-destructive"
        disabled={pending || !!disabledReason}
        onClick={() => {
          if (!window.confirm(`${what} verwijderen? Dit kan niet ongedaan worden gemaakt.`)) return
          setError(null)
          start(async () => {
            const result = await run()
            if (result.success) onDone()
            else setError(result.error)
          })
        }}
      >
        {pending ? 'Bezig...' : 'Verwijderen'}
      </Button>
      {disabledReason && <p className="mt-1 text-xs text-muted-foreground">{disabledReason}</p>}
      {error && <p role="alert" className="mt-1 text-sm text-destructive">{error}</p>}
    </div>
  )
}

function Check({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={checked} className="size-4 accent-[var(--color-brand-green)]" />
      {label}
    </label>
  )
}

// ---------- Interviewvraag ----------

type InterviewQ = { id: string; type: string; text: string; category: string | null; scored: boolean; stepOrder: number; active: boolean }

export function QuickInterviewQuestionEdit({ q, types }: { q: InterviewQ; types: Record<string, string> }) {
  return (
    <QuickEditSheet label="Interviewvraag snel bewerken" title="Interviewvraag" description="Tekst, categorie, volgorde en status.">
      {(close) => <InterviewQuestionEditForm q={q} types={types} onDone={close} />}
    </QuickEditSheet>
  )
}

function InterviewQuestionEditForm({ q, types, onDone }: { q: InterviewQ; types: Record<string, string>; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => quickUpdateInterviewQuestion(q.id, fd), onDone)
  return (
    <div className="space-y-4">
      <form action={submit} className="space-y-4">
        <Field id={`iq-type-${q.id}`} label="Type">
          <select id={`iq-type-${q.id}`} name="type" defaultValue={q.type} className={selectClasses}>
            {Object.entries(types).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </Field>
        <Field id={`iq-text-${q.id}`} label="Vraag">
          <Textarea id={`iq-text-${q.id}`} name="text" rows={3} defaultValue={q.text} required maxLength={500} />
        </Field>
        <Field id={`iq-cat-${q.id}`} label="Categorie (optioneel)">
          <Input id={`iq-cat-${q.id}`} name="category" defaultValue={q.category ?? ''} maxLength={100} />
        </Field>
        <Field id={`iq-ord-${q.id}`} label="Volgorde">
          <Input id={`iq-ord-${q.id}`} name="stepOrder" type="number" defaultValue={q.stepOrder} />
        </Field>
        <Check name="scored" label="Gescoord" checked={q.scored} />
        <Check name="active" label="Actief" checked={q.active} />
        <Footer isPending={isPending} error={error} onCancel={onDone} />
      </form>
      <DeleteButton what="Deze vraag" run={() => quickDeleteInterviewQuestion(q.id)} onDone={onDone} />
    </div>
  )
}

// ---------- Onboarding-stap ----------

type Step = { id: string; title: string; description: string | null; stepOrder: number }

export function QuickOnboardingStepEdit({ step, used }: { step: Step; used: number }) {
  return (
    <QuickEditSheet label={`${step.title} snel bewerken`} title={step.title} description="Titel, uitleg en volgorde van deze stap.">
      {(close) => <OnboardingStepEditForm step={step} used={used} onDone={close} />}
    </QuickEditSheet>
  )
}

function OnboardingStepEditForm({ step, used, onDone }: { step: Step; used: number; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => quickUpdateOnboardingStep(step.id, fd), onDone)
  return (
    <div className="space-y-4">
      <form action={submit} className="space-y-4">
        <Field id={`os-title-${step.id}`} label="Titel">
          <Input id={`os-title-${step.id}`} name="title" defaultValue={step.title} required maxLength={200} />
        </Field>
        <Field id={`os-desc-${step.id}`} label="Uitleg (optioneel)">
          <Textarea id={`os-desc-${step.id}`} name="description" rows={3} defaultValue={step.description ?? ''} maxLength={1000} />
        </Field>
        <Field id={`os-ord-${step.id}`} label="Volgorde">
          <Input id={`os-ord-${step.id}`} name="stepOrder" type="number" defaultValue={step.stepOrder} />
        </Field>
        <Footer isPending={isPending} error={error} onCancel={onDone} />
      </form>
      <DeleteButton
        what="Deze stap"
        run={() => quickDeleteOnboardingStep(step.id)}
        onDone={onDone}
        disabledReason={used > 0 ? `In gebruik bij ${used} sollicitatie(s), niet te verwijderen.` : undefined}
      />
    </div>
  )
}

// ---------- Formuliervraag ----------

type FormQ = { id: string; form: string; label: string; helpText: string | null; fieldType: string; options: string[]; required: boolean; stepOrder: number; active: boolean }

export function QuickFormQuestionEdit({ q, fieldTypes }: { q: FormQ; fieldTypes: Record<string, string> }) {
  return (
    <QuickEditSheet label={`${q.label} snel bewerken`} title={q.label} description="Eerder gegeven antwoorden blijven bij de oorspronkelijke vraagtekst bewaard.">
      {(close) => <FormQuestionEditForm q={q} fieldTypes={fieldTypes} onDone={close} />}
    </QuickEditSheet>
  )
}

function FormQuestionEditForm({ q, fieldTypes, onDone }: { q: FormQ; fieldTypes: Record<string, string>; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => quickUpdateFormQuestion(q.id, fd), onDone)
  return (
    <div className="space-y-4">
      <form action={submit} className="space-y-4">
        <input type="hidden" name="form" value={q.form} />
        <Field id={`fq-label-${q.id}`} label="Vraag">
          <Input id={`fq-label-${q.id}`} name="label" defaultValue={q.label} required maxLength={200} />
        </Field>
        <Field id={`fq-help-${q.id}`} label="Toelichting (optioneel)">
          <Input id={`fq-help-${q.id}`} name="helpText" defaultValue={q.helpText ?? ''} maxLength={300} />
        </Field>
        <Field id={`fq-type-${q.id}`} label="Antwoordtype">
          <select id={`fq-type-${q.id}`} name="fieldType" defaultValue={q.fieldType} className={selectClasses}>
            {Object.entries(fieldTypes).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </Field>
        <Field id={`fq-opt-${q.id}`} label="Keuzes (alleen bij keuzelijst, één per regel)">
          <Textarea id={`fq-opt-${q.id}`} name="options" rows={3} defaultValue={q.options.join('\n')} />
        </Field>
        <Field id={`fq-ord-${q.id}`} label="Volgorde">
          <Input id={`fq-ord-${q.id}`} name="stepOrder" type="number" defaultValue={q.stepOrder} />
        </Field>
        <Check name="required" label="Verplicht" checked={q.required} />
        <Check name="active" label="Actief" checked={q.active} />
        <Footer isPending={isPending} error={error} onCancel={onDone} />
      </form>
      <DeleteButton what="Deze vraag" run={() => quickDeleteFormQuestion(q.id)} onDone={onDone} />
    </div>
  )
}
