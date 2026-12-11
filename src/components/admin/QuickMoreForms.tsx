'use client'

/**
 * QuickMoreForms.tsx
 * WAT:    Snelle bewerkformulieren (zijpaneel) voor de overige overzichten: functiecategorieën, webhooks,
 *         kennisbank, vacature-publicatie (Marketing) en een knop om een gedeeld profiel in te trekken.
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Unlink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { QuickEditSheet } from '@/components/admin/QuickEditSheet'
import { Field, Footer, selectClasses, useQuickSubmit } from '@/components/admin/QuickCrmForms'
import { quickUpdateJobCategory } from '@/services/job-categories'
import { updateWebhookEndpoint } from '@/services/webhooks'
import { updateChatKbEntry } from '@/services/chat-kb'
import { quickUpdateVacancyPosting } from '@/services/vacancy-postings'
import { unshareApplication } from '@/services/client-portal'
import { updateApiKey } from '@/services/api-keys'
import { updateMailRecipient } from '@/services/mail-admin'
import type { JobBranche, JobLevel, WebhookEvent } from '@/types/database'

const BRANCHE_LABELS: Record<JobBranche, string> = {
  mining_operations: 'Mijnbouw operaties',
  technical_maintenance: 'Technisch onderhoud',
  trades: 'Vakmanschap',
  hospitality_camp: 'Camp/hospitality',
  administration_support: 'Administratie',
  security_safety: 'Beveiliging/veiligheid',
  logistics_warehouse: 'Logistiek/magazijn',
}
const LEVEL_LABELS: Record<JobLevel, string> = {
  helper: 'Helper',
  operator: 'Operator',
  skilled: 'Vakbekwaam',
  supervisor: 'Supervisor',
  administrative: 'Administratief',
}
const EVENT_LABELS: Record<WebhookEvent, string> = {
  'application.created': 'Sollicitatie aangemaakt',
  'application.status_changed': 'Status gewijzigd',
  'vacancy_request.created': 'Vacature-aanvraag ontvangen',
}
const AUDIENCE_LABELS: Record<string, string> = { public: 'Website-bezoekers', hr: 'HR-medewerkers', both: 'Beide' }

function Active({ checked, label = 'Actief' }: { checked: boolean; label?: string }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name="active" defaultChecked={checked} className="size-4 accent-[var(--color-brand-green)]" />
      {label}
    </label>
  )
}

// ---------- Functiecategorie ----------

export function QuickJobCategoryEdit({ category }: { category: { id: string; name: string; branche: JobBranche; level: JobLevel; active: boolean } }) {
  return (
    <QuickEditSheet label={`${category.name} snel bewerken`} title={category.name} description="Naam, branche, niveau en status.">
      {(close) => <JobCategoryForm category={category} onDone={close} />}
    </QuickEditSheet>
  )
}

function JobCategoryForm({ category, onDone }: { category: { id: string; name: string; branche: JobBranche; level: JobLevel; active: boolean }; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => quickUpdateJobCategory(category.id, fd), onDone)
  const k = category.id
  return (
    <form action={submit} className="space-y-4">
      <Field id={`jc-name-${k}`} label="Functienaam">
        <Input id={`jc-name-${k}`} name="name" defaultValue={category.name} required maxLength={200} />
      </Field>
      <Field id={`jc-br-${k}`} label="Branche">
        <select id={`jc-br-${k}`} name="branche" defaultValue={category.branche} className={selectClasses}>
          {Object.entries(BRANCHE_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </Field>
      <Field id={`jc-lv-${k}`} label="Niveau">
        <select id={`jc-lv-${k}`} name="level" defaultValue={category.level} className={selectClasses}>
          {Object.entries(LEVEL_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </Field>
      <Active checked={category.active} />
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

// ---------- Webhook ----------

export function QuickWebhookEdit({ webhook }: { webhook: { id: string; name: string; url: string; events: string[]; active: boolean } }) {
  return (
    <QuickEditSheet label={`${webhook.name} snel bewerken`} title={webhook.name} description="Het secret blijft ongewijzigd.">
      {(close) => <WebhookForm webhook={webhook} onDone={close} />}
    </QuickEditSheet>
  )
}

function WebhookForm({ webhook, onDone }: { webhook: { id: string; name: string; url: string; events: string[]; active: boolean }; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => updateWebhookEndpoint(webhook.id, fd), onDone)
  const k = webhook.id
  return (
    <form action={submit} className="space-y-4">
      <Field id={`wh-name-${k}`} label="Naam">
        <Input id={`wh-name-${k}`} name="name" defaultValue={webhook.name} required maxLength={200} />
      </Field>
      <Field id={`wh-url-${k}`} label="URL">
        <Input id={`wh-url-${k}`} name="url" type="url" defaultValue={webhook.url} required maxLength={1000} />
      </Field>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Events</legend>
        {(Object.entries(EVENT_LABELS) as [WebhookEvent, string][]).map(([event, label]) => (
          <label key={event} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="events" value={event} defaultChecked={webhook.events.includes(event)} className="size-4 accent-[var(--color-brand-green)]" />
            {label}
          </label>
        ))}
      </fieldset>
      <Active checked={webhook.active} />
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

// ---------- Kennisbank ----------

export function QuickKbEdit({ entry }: { entry: { id: string; topic: string; content: string; audience: string; active: boolean } }) {
  return (
    <QuickEditSheet label={`${entry.topic} snel bewerken`} title={entry.topic} description="Onderwerp, tekst en doelgroep.">
      {(close) => <KbForm entry={entry} onDone={close} />}
    </QuickEditSheet>
  )
}

function KbForm({ entry, onDone }: { entry: { id: string; topic: string; content: string; audience: string; active: boolean }; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => updateChatKbEntry(entry.id, fd), onDone)
  const k = entry.id
  return (
    <form action={submit} className="space-y-4">
      <Field id={`kb-topic-${k}`} label="Onderwerp">
        <Input id={`kb-topic-${k}`} name="topic" defaultValue={entry.topic} required maxLength={200} />
      </Field>
      <Field id={`kb-aud-${k}`} label="Voor">
        <select id={`kb-aud-${k}`} name="audience" defaultValue={entry.audience} className={selectClasses}>
          {Object.entries(AUDIENCE_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </Field>
      <Field id={`kb-content-${k}`} label="Tekst">
        <Textarea id={`kb-content-${k}`} name="content" defaultValue={entry.content} required rows={10} maxLength={8000} />
      </Field>
      <Active checked={entry.active} />
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

// ---------- Vacature publiceren ----------

export function QuickPostingEdit({ posting }: { posting: { requestId: string; title: string; published: boolean; publishFrom: string | null; closingDate: string | null } }) {
  return (
    <QuickEditSheet label={`${posting.title} publicatie snel bewerken`} title={posting.title} description="Publiceren of terugtrekken, en de periode op de website.">
      {(close) => <PostingForm posting={posting} onDone={close} />}
    </QuickEditSheet>
  )
}

function PostingForm({ posting, onDone }: { posting: { requestId: string; published: boolean; publishFrom: string | null; closingDate: string | null }; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => quickUpdateVacancyPosting(posting.requestId, fd), onDone)
  const k = posting.requestId
  return (
    <form action={submit} className="space-y-4">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="published" defaultChecked={posting.published} className="size-4 accent-[var(--color-brand-green)]" />
        Gepubliceerd op de website
      </label>
      <Field id={`po-from-${k}`} label="Plaatsen vanaf (leeg = direct)">
        <Input id={`po-from-${k}`} name="publishFrom" type="date" defaultValue={posting.publishFrom ?? ''} />
      </Field>
      <Field id={`po-to-${k}`} label="Laatste dag (leeg = geen einddatum)">
        <Input id={`po-to-${k}`} name="closingDate" type="date" defaultValue={posting.closingDate ?? ''} />
      </Field>
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

// ---------- Gedeeld profiel intrekken ----------

export function UnshareButton({ shareId, applicationId, name }: { shareId: string; applicationId: string; name: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        title="Delen stoppen"
        aria-label={`Delen van ${name} stoppen`}
        disabled={isPending}
        onClick={() => {
          if (!window.confirm(`Het profiel van ${name} niet meer delen met deze client?`)) return
          setError(null)
          startTransition(async () => {
            try {
              await unshareApplication(shareId, applicationId)
              router.refresh()
            } catch {
              setError('Intrekken is niet gelukt.')
            }
          })
        }}
      >
        <Unlink className="size-4" />
      </Button>
      {error && <span role="alert" className="text-xs text-destructive">{error}</span>}
    </>
  )
}

// ---------- API-sleutels ----------

const SCOPE_LABELS: Record<string, string> = {
  'applications:read': 'Sollicitaties lezen',
  'applications:write': 'Sollicitaties aanmaken',
}

export interface ApiKeyLite {
  id: string
  name: string
  keyPrefix: string
  scopes: string[]
  active: boolean
  lastUsedAt: string | null
  createdAt: string
}

export function QuickApiKeyEdit({ apiKey }: { apiKey: ApiKeyLite }) {
  return (
    <QuickEditSheet label={`${apiKey.name} snel bewerken`} title={apiKey.name} description="Naam en rechten. De sleutel zelf verandert niet.">
      {(close) => <ApiKeyForm apiKey={apiKey} onDone={close} />}
    </QuickEditSheet>
  )
}

function ApiKeyForm({ apiKey, onDone }: { apiKey: ApiKeyLite; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => updateApiKey(apiKey.id, fd), onDone)
  const k = apiKey.id
  return (
    <form action={submit} className="space-y-4">
      <Field id={`ak-name-${k}`} label="Naam">
        <Input id={`ak-name-${k}`} name="name" defaultValue={apiKey.name} required maxLength={200} />
      </Field>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Scopes</legend>
        {Object.entries(SCOPE_LABELS).map(([scope, label]) => (
          <label key={scope} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="scopes" value={scope} defaultChecked={apiKey.scopes.includes(scope)} className="size-4 accent-[var(--color-brand-green)]" />
            {label}
          </label>
        ))}
      </fieldset>
      {!apiKey.active && <p className="text-xs text-muted-foreground">Deze sleutel is ingetrokken en werkt niet meer.</p>}
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}

function DetailList({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="space-y-3 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="rounded-lg border border-border p-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ApiKeyDetail({ apiKey }: { apiKey: ApiKeyLite }) {
  return (
    <QuickEditSheet icon="eye" label={`${apiKey.name} details`} title={apiKey.name} description="De volledige sleutel wordt nooit opnieuw getoond.">
      {() => (
        <DetailList
          rows={[
            ['Sleutel', <code key="p" className="font-mono text-xs">{apiKey.keyPrefix}…</code>],
            ['Scopes', apiKey.scopes.map((s) => SCOPE_LABELS[s] ?? s).join(', ') || '—'],
            ['Status', apiKey.active ? 'Actief' : 'Ingetrokken'],
            ['Aangemaakt', apiKey.createdAt],
            ['Laatst gebruikt', apiKey.lastUsedAt ?? 'Nooit'],
          ]}
        />
      )}
    </QuickEditSheet>
  )
}

// ---------- E-mail (outbox) ----------

export interface MailLite {
  id: string
  toEmail: string
  subject: string
  template: string
  statusLabel: string
  status: string
  attempts: number
  lastError: string | null
  sensitive: boolean
  createdAt: string
  sentAt: string | null
}

export function MailDetail({ mail }: { mail: MailLite }) {
  return (
    <QuickEditSheet icon="eye" label={`Mail aan ${mail.toEmail} details`} title={mail.toEmail} description="De inhoud van een mail wordt bewust niet getoond.">
      {() => (
        <DetailList
          rows={[
            ['Onderwerp', mail.subject],
            ['Soort', mail.template],
            ['Status', mail.statusLabel],
            ['Pogingen', String(mail.attempts)],
            ['Laatste fout', mail.lastError ?? '—'],
            ['Aangemaakt', mail.createdAt],
            ['Verstuurd', mail.sentAt ?? '—'],
          ]}
        />
      )}
    </QuickEditSheet>
  )
}

/** Adres van een mislukte of overgeslagen mail corrigeren (niet bij mails met een eenmalige link). */
export function QuickMailEdit({ mail }: { mail: MailLite }) {
  return (
    <QuickEditSheet label={`Mail aan ${mail.toEmail} snel bewerken`} title={mail.toEmail} description={mail.subject}>
      {(close) => <MailForm mail={mail} onDone={close} />}
    </QuickEditSheet>
  )
}

function MailForm({ mail, onDone }: { mail: MailLite; onDone: () => void }) {
  const { error, isPending, submit } = useQuickSubmit((fd) => updateMailRecipient(mail.id, fd), onDone)
  return (
    <form action={submit} className="space-y-4">
      <Field id={`ml-to-${mail.id}`} label="Verzenden naar">
        <Input id={`ml-to-${mail.id}`} name="toEmail" type="email" defaultValue={mail.toEmail} required maxLength={200} />
      </Field>
      <p className="text-xs text-muted-foreground">Na opslaan kun je de mail opnieuw laten versturen met de knop Opnieuw proberen.</p>
      <Footer isPending={isPending} error={error} onCancel={onDone} />
    </form>
  )
}
