/**
 * admin/settings/forms/page.tsx
 * WAT:    Beheer van eigen vragen op de publieke formulieren (/apply en /request-staffing):
 *         toevoegen, aanpassen, verplicht maken, herordenen, uitzetten en verwijderen.
 */

import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { listFormQuestions } from '@/services/form-answers'
import {
  createFormQuestion,
  deleteFormQuestion,
  toggleFormQuestion,
  updateFormQuestion,
} from '@/services/form-questions'
import { FIELD_TYPE_LABELS, FORM_LABELS, type FieldType, type FormKey, type FormQuestion } from '@/lib/form-questions'
import { AdminShell } from '@/components/admin/AdminShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const selectClasses =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

function QuestionFields({ form, q, prefix }: { form: FormKey; q?: FormQuestion; prefix: string }) {
  return (
    <>
      <input type="hidden" name="form" value={form} />
      <div className="space-y-1.5">
        <Label htmlFor={`${prefix}-label`}>Vraag</Label>
        <Input id={`${prefix}-label`} name="label" defaultValue={q?.label} required maxLength={200} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${prefix}-help`}>Toelichting (optioneel)</Label>
        <Input id={`${prefix}-help`} name="helpText" defaultValue={q?.helpText ?? ''} maxLength={300} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${prefix}-type`}>Antwoordtype</Label>
          <select id={`${prefix}-type`} name="fieldType" defaultValue={q?.fieldType ?? 'text'} className={selectClasses}>
            {(Object.entries(FIELD_TYPE_LABELS) as [FieldType, string][]).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${prefix}-order`}>Volgorde</Label>
          <Input id={`${prefix}-order`} name="stepOrder" type="number" defaultValue={q?.stepOrder ?? 0} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${prefix}-options`}>Keuzes (alleen bij keuzelijst, één per regel)</Label>
        <textarea
          id={`${prefix}-options`}
          name="options"
          rows={3}
          defaultValue={q?.options.join('\n') ?? ''}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
        />
      </div>
      <label className="flex items-center gap-2 text-sm text-foreground">
        <input type="checkbox" name="required" defaultChecked={q?.required} className="size-4" />
        Verplicht
      </label>
    </>
  )
}

export default async function FormsSettingsPage() {
  const session = await requireAccess('settings', 'read')
  const canEdit = atLeast((await getAccessMap(session)).settings, 'edit')
  const forms = Object.keys(FORM_LABELS) as FormKey[]
  const all = await Promise.all(forms.map((f) => listFormQuestions(f, false)))

  return (
    <AdminShell session={session}>
      <h1 className="mb-1 text-lg font-semibold text-foreground">Formulieren</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        Voeg eigen vragen toe aan de publieke formulieren. Ze verschijnen onderaan het formulier (bij de sollicitatie op de laatste stap)
        en de antwoorden staan bij de sollicitatie of aanvraag. De standaardvelden (naam, contact, documenten, enzovoort) staan vast.
        Wijzig je een vraag later, dan blijven eerder gegeven antwoorden bij de oorspronkelijke vraagtekst bewaard.
      </p>

      <div className="space-y-10">
        {forms.map((form, i) => {
          const questions = all[i]
          return (
            <section key={form} className="grid gap-6 lg:grid-cols-[1fr_22rem]">
              <div>
                <h2 className="mb-3 text-base font-semibold text-foreground">
                  {FORM_LABELS[form]} <span className="text-sm font-normal text-muted-foreground">({questions.length})</span>
                </h2>
                <ol className="space-y-3">
                  {questions.length === 0 && <li className="text-sm text-muted-foreground">Nog geen eigen vragen.</li>}
                  {questions.map((q) => (
                    <li key={q.id} className="rounded-xl border border-border bg-card p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">{q.label}</span>
                        <Badge variant="outline">{FIELD_TYPE_LABELS[q.fieldType as FieldType] ?? q.fieldType}</Badge>
                        {q.required && <Badge variant="secondary">Verplicht</Badge>}
                        <Badge variant={q.active ? 'default' : 'secondary'}>{q.active ? 'Actief' : 'Uit'}</Badge>
                      </div>
                      {canEdit && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs text-primary">Bewerken</summary>
                          <form action={updateFormQuestion.bind(null, q.id)} className="mt-3 space-y-3">
                            <QuestionFields form={form} q={q} prefix={`q-${q.id}`} />
                            <div className="flex flex-wrap gap-2">
                              <Button type="submit" size="sm">Opslaan</Button>
                              <Button type="submit" size="sm" variant="outline" formAction={toggleFormQuestion.bind(null, q.id, !q.active)} formNoValidate>
                                {q.active ? 'Uitzetten' : 'Aanzetten'}
                              </Button>
                              <Button type="submit" size="sm" variant="ghost" className="text-destructive" formAction={deleteFormQuestion.bind(null, q.id)} formNoValidate>
                                Verwijderen
                              </Button>
                            </div>
                          </form>
                        </details>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
              {canEdit && (
                <form action={createFormQuestion} className="h-fit space-y-3 rounded-xl border border-border bg-card p-4">
                  <h3 className="text-sm font-semibold text-foreground">Vraag toevoegen</h3>
                  <QuestionFields form={form} prefix={`new-${form}`} />
                  <Button type="submit">Toevoegen</Button>
                </form>
              )}
            </section>
          )
        })}
      </div>
    </AdminShell>
  )
}
