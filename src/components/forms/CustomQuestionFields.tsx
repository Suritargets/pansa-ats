'use client'

/**
 * CustomQuestionFields.tsx
 * WAT:    Toont de eigen vragen van een formulier. Zonder `values/onChange` zijn het gewone velden
 *         (`cq_<id>`) voor een <form action>; met `values/onChange` werkt het binnen een react-hook-form-wizard.
 */

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { FormQuestion } from '@/lib/form-questions'

const selectClasses =
  'h-8 max-sm:h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

export function CustomQuestionFields({
  questions,
  values,
  onChange,
  title = 'Aanvullende vragen',
}: {
  questions: FormQuestion[]
  values?: Record<string, string>
  onChange?: (id: string, value: string) => void
  title?: string
}) {
  if (questions.length === 0) return null
  const controlled = values !== undefined && onChange !== undefined

  return (
    <section className="space-y-4">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {questions.map((q) => {
          const id = `cq_${q.id}`
          const common = {
            id,
            name: id,
            required: q.required,
            ...(controlled ? { value: values[q.id] ?? '', onChange: (e: { target: { value: string } }) => onChange(q.id, e.target.value) } : {}),
          }
          return (
            <div key={q.id} className={q.fieldType === 'textarea' ? 'space-y-1.5 sm:col-span-2' : 'space-y-1.5'}>
              <Label htmlFor={id}>
                {q.label}
                {q.required && <span className="text-destructive"> *</span>}
              </Label>
              {q.fieldType === 'textarea' && <Textarea {...common} rows={3} maxLength={2000} />}
              {q.fieldType === 'select' && (
                <select {...common} className={selectClasses}>
                  <option value="">Kies...</option>
                  {q.options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              )}
              {q.fieldType === 'yesno' && (
                <select {...common} className={selectClasses}>
                  <option value="">Kies...</option>
                  <option value="Ja">Ja</option>
                  <option value="Nee">Nee</option>
                </select>
              )}
              {q.fieldType === 'number' && <Input {...common} type="number" />}
              {q.fieldType === 'date' && <Input {...common} type="date" />}
              {q.fieldType === 'text' && <Input {...common} maxLength={500} />}
              {q.helpText && <p className="text-xs text-muted-foreground">{q.helpText}</p>}
            </div>
          )
        })}
      </div>
    </section>
  )
}
