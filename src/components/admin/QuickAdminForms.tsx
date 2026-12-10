'use client'

/**
 * QuickAdminForms.tsx
 * WAT:    Bewerkformulieren voor de overzichten Gebruikers en Client-vacatures: snel zijpaneel (Zap),
 *         volledig paneel (potlood) en het volledige gebruikersformulier op de detailpagina.
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { QuickEditSheet } from '@/components/admin/QuickEditSheet'
import { Field, Footer, selectClasses, useQuickSubmit } from '@/components/admin/QuickCrmForms'
import { quickUpdateUser, updateUser } from '@/services/users'
import { updateVacancyRequest } from '@/services/client-portal'
import type { UserRole, VacancyRequestStatus } from '@/types/database'

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super admin',
  hr_staff: 'HR-medewerker',
  recruiter: 'Recruiter',
  marketing: 'Marketing',
  client: 'Client (portal)',
  candidate: 'Kandidaat (portal)',
}
const STAFF_ROLE_OPTIONS = ['super_admin', 'hr_staff', 'recruiter', 'marketing']

const REQUEST_STATUS_LABELS: Record<VacancyRequestStatus, string> = {
  submitted: 'Verstuurd',
  reviewing: 'In behandeling',
  approved: 'Goedgekeurd',
  fulfilled: 'Vervuld',
  rejected: 'Afgewezen',
}

export interface UserLite {
  id: string
  fullName: string
  email: string
  role: UserRole
  active: boolean
}

function UserFields({ user, isSelf, withEmail, k }: { user: UserLite; isSelf: boolean; withEmail: boolean; k: string }) {
  const fixedRole = user.role === 'client' || user.role === 'candidate'
  return (
    <>
      <Field id={`u-name-${k}`} label="Naam">
        <Input id={`u-name-${k}`} name="fullName" defaultValue={user.fullName} required maxLength={200} />
      </Field>
      {withEmail && (
        <Field id={`u-email-${k}`} label="E-mail">
          <Input id={`u-email-${k}`} name="email" type="email" defaultValue={user.email} required maxLength={200} />
        </Field>
      )}
      {fixedRole ? (
        <p className="text-sm text-muted-foreground">Rol: {ROLE_LABELS[user.role]} (niet te wijzigen)</p>
      ) : (
        <Field id={`u-role-${k}`} label="Rol">
          <select id={`u-role-${k}`} name="role" defaultValue={user.role} disabled={isSelf} className={selectClasses}>
            {STAFF_ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </Field>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={user.active} disabled={isSelf} className="size-4 accent-[var(--color-brand-green)]" />
        Account actief
      </label>
      {isSelf && <p className="text-xs text-muted-foreground">Je eigen rol en status kun je niet wijzigen.</p>}
    </>
  )
}

export function QuickUserEdit({ user, isSelf }: { user: UserLite; isSelf: boolean }) {
  return (
    <QuickEditSheet label={`${user.fullName} snel bewerken`} title={user.fullName} description={user.email}>
      {(close) => <QuickUserForm user={user} isSelf={isSelf} onDone={close} />}
    </QuickEditSheet>
  )
}

function QuickUserForm({ user, isSelf, onDone }: { user: UserLite; isSelf: boolean; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => quickUpdateUser(user.id, fd), onDone)
  return (
    <form action={submit} className="space-y-4">
      <UserFields user={user} isSelf={isSelf} withEmail={false} k={`q-${user.id}`} />
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

/** Volledig formulier op de detailpagina. */
export function UserEditForm({ user, isSelf }: { user: UserLite; isSelf: boolean }) {
  const router = useRouter()
  const [saved, setSaved] = useState(false)
  const { error, isPending, submit } = useQuickSubmit(
    (fd) => updateUser(user.id, fd),
    () => {
      setSaved(true)
      router.refresh()
    }
  )
  return (
    <form id="bewerken" action={(fd) => { setSaved(false); submit(fd) }} className="max-w-md scroll-mt-20 space-y-4">
      <UserFields user={user} isSelf={isSelf} withEmail k={`f-${user.id}`} />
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
  )
}

// ---------- Client-vacatures ----------

export interface RequestLite {
  id: string
  clientName: string
  status: VacancyRequestStatus
  quantity: number
  referenceNumber: string | null
  notes: string | null
  jobCategoryId: string | null
}

export function QuickRequestEdit({ request, jobCategories, full = false }: { request: RequestLite; jobCategories?: { id: string; name: string }[]; full?: boolean }) {
  return (
    <QuickEditSheet
      icon={full ? 'pencil' : 'zap'}
      label={`${request.clientName} aanvraag ${full ? 'bewerken' : 'snel bewerken'}`}
      title={request.clientName}
      description={full ? 'Alle gegevens van de aanvraag.' : 'Status, aantal en referentie.'}
    >
      {(close) => <RequestForm request={request} jobCategories={full ? jobCategories ?? [] : null} onDone={close} />}
    </QuickEditSheet>
  )
}

function RequestForm({ request, jobCategories, onDone }: { request: RequestLite; jobCategories: { id: string; name: string }[] | null; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => updateVacancyRequest(request.id, fd), onDone)
  const k = request.id
  return (
    <form action={submit} className="space-y-4">
      <Field id={`vr-status-${k}`} label="Status">
        <select id={`vr-status-${k}`} name="status" defaultValue={request.status} className={selectClasses}>
          {Object.entries(REQUEST_STATUS_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </Field>
      {jobCategories && (
        <Field id={`vr-job-${k}`} label="Functie">
          <select id={`vr-job-${k}`} name="jobCategoryId" defaultValue={request.jobCategoryId ?? ''} className={selectClasses}>
            <option value="">— geen —</option>
            {jobCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`vr-qty-${k}`} label="Aantal">
          <Input id={`vr-qty-${k}`} name="quantity" type="number" min={1} max={999} defaultValue={request.quantity} required />
        </Field>
        <Field id={`vr-ref-${k}`} label="Req# / RFP-ID#">
          <Input id={`vr-ref-${k}`} name="referenceNumber" defaultValue={request.referenceNumber ?? ''} maxLength={100} />
        </Field>
      </div>
      {jobCategories && (
        <Field id={`vr-notes-${k}`} label="Notities (intern)">
          <Textarea id={`vr-notes-${k}`} name="notes" defaultValue={request.notes ?? ''} rows={4} maxLength={4000} />
        </Field>
      )}
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}
