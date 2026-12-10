'use client'

/**
 * QuickWorkForms.tsx
 * WAT:    Bewerkformulieren voor de overzichten Contracten, Overeenkomsten en Trainingen: een snel zijpaneel
 *         (Zap-knop) en, waar nodig, een volledig bewerkpaneel (potlood-knop) of formulier op de detailpagina.
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { QuickEditSheet } from '@/components/admin/QuickEditSheet'
import { Field, Footer, selectClasses, useQuickSubmit } from '@/components/admin/QuickCrmForms'
import { quickUpdateContract, updateContract } from '@/services/contracts'
import { quickUpdateAgreement } from '@/services/agreements'
import { deleteTraining, quickUpdateTraining, setCandidateTrainingProgress, updateTraining } from '@/services/trainings'
import { AGREEMENT_STATUS_LABELS } from '@/lib/service-agreements'
import type { ServiceResult } from '@/lib/service-result'
import type { ServiceAgreement } from '../../../drizzle/schema'
import type { ContractStage, ContractStatus, EmploymentContract, Training, TrainingProgressStatus } from '@/types/database'

const STAGE_LABELS: Record<ContractStage, string> = {
  probation_2m: 'Proeftijd (2 maanden)',
  term_4m: 'Termijn (4 maanden)',
  extension_6m: 'Verlenging (6 maanden)',
  extension_12m: 'Verlenging (12 maanden)',
  permanent: 'Vast',
}
const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = { draft: 'Concept', active: 'Actief', ended: 'Beëindigd', terminated: 'Ontbonden' }
const PROGRESS_LABELS: Record<TrainingProgressStatus, string> = {
  not_started: 'Nog niet gestart',
  in_progress: 'Bezig',
  completed: 'Voltooid',
  failed: 'Niet gehaald',
}

function Options({ labels }: { labels: Record<string, string> }) {
  return (
    <>
      {Object.entries(labels).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </>
  )
}

// ---------- Contracten ----------

function ContractStatusSelect({ id, value }: { id: string; value: ContractStatus }) {
  return (
    <Field id={id} label="Status">
      <select id={id} name="status" defaultValue={value} className={selectClasses}>
        <Options labels={CONTRACT_STATUS_LABELS} />
      </select>
    </Field>
  )
}

export function QuickContractEdit({ contract, applicationId, name }: { contract: EmploymentContract; applicationId: string; name: string }) {
  return (
    <QuickEditSheet label={`${name} contract snel bewerken`} title={name} description={`${STAGE_LABELS[contract.stage]} — status, einddatum en badge.`}>
      {(close) => <QuickContractForm contract={contract} applicationId={applicationId} onDone={close} />}
    </QuickEditSheet>
  )
}

function QuickContractForm({ contract, applicationId, onDone }: { contract: EmploymentContract; applicationId: string; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => quickUpdateContract(contract.id, applicationId, fd), onDone)
  const k = contract.id
  return (
    <form action={submit} className="space-y-4">
      <ContractStatusSelect id={`qk-status-${k}`} value={contract.status} />
      <Field id={`qk-end-${k}`} label="Einde contract">
        <Input id={`qk-end-${k}`} name="endDate" type="date" defaultValue={contract.endDate ?? ''} />
      </Field>
      <Field id={`qk-badge-${k}`} label="Badgenummer">
        <Input id={`qk-badge-${k}`} name="badgeNumber" defaultValue={contract.badgeNumber ?? ''} maxLength={50} />
      </Field>
      <Field id={`qk-badgeexp-${k}`} label="Badge vervalt op">
        <Input id={`qk-badgeexp-${k}`} name="badgeExpiryDate" type="date" defaultValue={contract.badgeExpiryDate ?? ''} />
      </Field>
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

/** Volledig bewerken van een contractstadium (zijpaneel). */
export function ContractEditSheet({ contract, applicationId, name }: { contract: EmploymentContract; applicationId: string; name: string }) {
  return (
    <QuickEditSheet icon="pencil" label={`${name} contract bewerken`} title={`Contract bewerken — ${name}`} description={STAGE_LABELS[contract.stage]}>
      {(close) => <FullContractForm contract={contract} applicationId={applicationId} onDone={close} />}
    </QuickEditSheet>
  )
}

function FullContractForm({ contract, applicationId, onDone }: { contract: EmploymentContract; applicationId: string; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => updateContract(contract.id, applicationId, fd), onDone)
  const k = contract.id
  return (
    <form action={submit} className="space-y-4">
      <Field id={`ck-stage-${k}`} label="Stadium">
        <select id={`ck-stage-${k}`} name="stage" defaultValue={contract.stage} className={selectClasses}>
          <Options labels={STAGE_LABELS} />
        </select>
      </Field>
      <ContractStatusSelect id={`ck-status-${k}`} value={contract.status} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`ck-start-${k}`} label="Start">
          <Input id={`ck-start-${k}`} name="startDate" type="date" defaultValue={contract.startDate ?? ''} />
        </Field>
        <Field id={`ck-end-${k}`} label="Einde">
          <Input id={`ck-end-${k}`} name="endDate" type="date" defaultValue={contract.endDate ?? ''} />
        </Field>
      </div>
      <Field id={`ck-wage-${k}`} label="Uurloon (USD)">
        <Input id={`ck-wage-${k}`} name="hourlyWage" inputMode="decimal" defaultValue={contract.hourlyWage ?? ''} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`ck-badge-${k}`} label="Badgenummer">
          <Input id={`ck-badge-${k}`} name="badgeNumber" defaultValue={contract.badgeNumber ?? ''} maxLength={50} />
        </Field>
        <Field id={`ck-badgeexp-${k}`} label="Badge vervalt op">
          <Input id={`ck-badgeexp-${k}`} name="badgeExpiryDate" type="date" defaultValue={contract.badgeExpiryDate ?? ''} />
        </Field>
      </div>
      <Field id={`ck-dep-${k}`} label="Afdeling">
        <Input id={`ck-dep-${k}`} name="department" defaultValue={contract.department ?? ''} maxLength={200} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`ck-level-${k}`} label="Level">
          <Input id={`ck-level-${k}`} name="jobLevel" defaultValue={contract.jobLevel ?? ''} maxLength={200} />
        </Field>
        <Field id={`ck-loc-${k}`} label="Project / locatie">
          <Input id={`ck-loc-${k}`} name="projectLocation" defaultValue={contract.projectLocation ?? ''} maxLength={200} />
        </Field>
      </div>
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

// ---------- Overeenkomsten ----------

export function QuickAgreementEdit({ agreement }: { agreement: ServiceAgreement }) {
  return (
    <QuickEditSheet label={`${agreement.title} snel bewerken`} title={agreement.title} description="Status, einddatum en opzegtermijn.">
      {(close) => <QuickAgreementForm agreement={agreement} onDone={close} />}
    </QuickEditSheet>
  )
}

function QuickAgreementForm({ agreement, onDone }: { agreement: ServiceAgreement; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => quickUpdateAgreement(agreement.id, fd), onDone)
  const k = agreement.id
  return (
    <form action={submit} className="space-y-4">
      <Field id={`qa-status-${k}`} label="Status">
        <select id={`qa-status-${k}`} name="status" defaultValue={agreement.status} className={selectClasses}>
          <Options labels={AGREEMENT_STATUS_LABELS} />
        </select>
      </Field>
      <Field id={`qa-end-${k}`} label="Einddatum (leeg = doorlopend)">
        <Input id={`qa-end-${k}`} name="endDate" type="date" defaultValue={agreement.endDate ?? ''} />
      </Field>
      <Field id={`qa-notice-${k}`} label="Opzegtermijn (dagen)">
        <Input id={`qa-notice-${k}`} name="noticeDays" type="number" min={0} max={365} defaultValue={agreement.noticeDays} />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="autoRenew" defaultChecked={agreement.autoRenew} className="size-4 accent-[var(--color-brand-green)]" />
        Automatisch verlengen
      </label>
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

// ---------- Trainingen ----------

export function QuickTrainingEdit({ training }: { training: Training }) {
  return (
    <QuickEditSheet label={`${training.title} snel bewerken`} title={training.title} description="Titel, standaard en duur.">
      {(close) => <QuickTrainingForm training={training} onDone={close} />}
    </QuickEditSheet>
  )
}

function QuickTrainingForm({ training, onDone }: { training: Training; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => quickUpdateTraining(training.id, fd), onDone)
  const k = training.id
  return (
    <form action={submit} className="space-y-4">
      <Field id={`qt-title-${k}`} label="Titel">
        <Input id={`qt-title-${k}`} name="title" defaultValue={training.title} required maxLength={200} />
      </Field>
      <Field id={`qt-std-${k}`} label="Standaard">
        <Input id={`qt-std-${k}`} name="standard" defaultValue={training.standard ?? ''} placeholder="bv. ASME, AWS, API" maxLength={100} />
      </Field>
      <Field id={`qt-hours-${k}`} label="Duur (uren)">
        <Input id={`qt-hours-${k}`} name="durationHours" inputMode="decimal" defaultValue={training.durationHours ?? ''} />
      </Field>
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

/** Volledig formulier op de detailpagina (met omschrijving) plus verwijderen. */
export function TrainingEditForm({ training, canDelete }: { training: Training; canDelete: boolean }) {
  const router = useRouter()
  const [saved, setSaved] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, startDelete] = useTransition()
  const { error, isPending, submit } = useQuickSubmit(
    (fd) => updateTraining(training.id, fd),
    () => {
      setSaved(true)
      router.refresh()
    }
  )
  return (
    <div id="bewerken" className="max-w-lg space-y-4">
      <form action={(fd) => { setSaved(false); submit(fd) }} className="space-y-4">
        <Field id="tr-title" label="Titel">
          <Input id="tr-title" name="title" defaultValue={training.title} required maxLength={200} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="tr-std" label="Standaard">
            <Input id="tr-std" name="standard" defaultValue={training.standard ?? ''} placeholder="bv. ASME, AWS, API" maxLength={100} />
          </Field>
          <Field id="tr-hours" label="Duur (uren)">
            <Input id="tr-hours" name="durationHours" inputMode="decimal" defaultValue={training.durationHours ?? ''} />
          </Field>
        </div>
        <Field id="tr-desc" label="Omschrijving">
          <Textarea id="tr-desc" name="description" defaultValue={training.description ?? ''} rows={4} maxLength={4000} />
        </Field>
        {saved && (
          <Alert>
            <AlertDescription>Opgeslagen.</AlertDescription>
          </Alert>
        )}
        {error && (
          <Alert variant="destructive">
            <AlertDescription role="alert">{error}</AlertDescription>
          </Alert>
        )}
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Bezig...' : 'Opslaan'}
        </Button>
      </form>
      <div className="border-t border-border pt-4">
        <Button
          type="button"
          variant="destructive"
          disabled={!canDelete || deleting}
          onClick={() => {
            if (!window.confirm('Deze training definitief verwijderen?')) return
            setDeleteError(null)
            startDelete(async () => {
              const result = await deleteTraining(training.id)
              if (result && !result.success) setDeleteError(result.error)
            })
          }}
        >
          Training verwijderen
        </Button>
        {!canDelete && <p className="mt-1 text-xs text-muted-foreground">Niet te verwijderen zolang er voortgang van kandidaten aan hangt.</p>}
        {deleteError && <p role="alert" className="mt-1 text-sm text-destructive">{deleteError}</p>}
      </div>
    </div>
  )
}

/** Voortgang van een kandidaat bij een training snel wijzigen. */
export function QuickProgressEdit({
  applicationId,
  trainingId,
  name,
  trainingTitle,
  status,
  score,
}: {
  applicationId: string
  trainingId: string
  name: string
  trainingTitle: string
  status: TrainingProgressStatus
  score: string | null
}) {
  return (
    <QuickEditSheet label={`${name} voortgang ${trainingTitle} wijzigen`} title={name} description={trainingTitle}>
      {(close) => <ProgressForm applicationId={applicationId} trainingId={trainingId} status={status} score={score} onDone={close} />}
    </QuickEditSheet>
  )
}

function ProgressForm({
  applicationId,
  trainingId,
  status,
  score,
  onDone,
}: {
  applicationId: string
  trainingId: string
  status: TrainingProgressStatus
  score: string | null
  onDone: () => void
}) {
  const { error, isPending, submit } = useQuickSubmit(async (fd): Promise<ServiceResult<null>> => {
    const next = String(fd.get('status') ?? '') as TrainingProgressStatus
    if (!(next in PROGRESS_LABELS)) return { success: false, error: 'Kies een status.' }
    const raw = String(fd.get('score') ?? '').trim().replace(',', '.')
    const value = raw === '' ? undefined : Number(raw)
    if (value !== undefined && (!Number.isFinite(value) || value < 0 || value > 100)) return { success: false, error: 'Score moet tussen 0 en 100 liggen.' }
    const result = await setCandidateTrainingProgress(applicationId, trainingId, next, value)
    return result.error ? { success: false, error: result.error } : { success: true, data: null }
  }, onDone)
  const k = `${applicationId}-${trainingId}`
  return (
    <form action={submit} className="space-y-4">
      <Field id={`qp-status-${k}`} label="Status">
        <select id={`qp-status-${k}`} name="status" defaultValue={status} className={selectClasses}>
          <Options labels={PROGRESS_LABELS} />
        </select>
      </Field>
      <Field id={`qp-score-${k}`} label="Score (0–100, optioneel)">
        <Input id={`qp-score-${k}`} name="score" inputMode="decimal" defaultValue={score ?? ''} />
      </Field>
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}
