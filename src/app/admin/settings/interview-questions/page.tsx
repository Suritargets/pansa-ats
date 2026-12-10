import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { listAllInterviewQuestions } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { InterviewQuestionForm } from '@/components/admin/InterviewQuestionForm'
import { deleteInterviewQuestion, updateInterviewQuestion } from '@/services/interview-questions'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { InterviewQuestionToggle } from '@/components/admin/InterviewQuestionToggle'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { InterviewType } from '@/types/database'

const TYPE_LABELS: Record<InterviewType, string> = {
  general: 'Algemeen',
  work_experience: 'Werkervaring',
  client: 'Klantgesprek',
  medical: 'Medische keuring',
  second_terms: 'Tweede gesprek',
}

export default async function InterviewQuestionsSettingsPage() {
  const session = await requireAccess('settings', 'read')
  const canEdit = atLeast((await getAccessMap(session)).settings, 'edit')
  const questions = await listAllInterviewQuestions()

  return (
    <AdminShell session={session}>
      <h1 className="mb-1 text-lg font-semibold text-foreground">Interviewvragen ({questions.length})</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Deze vragenbank stuurt het interview-formulier op de sollicitatiedetailpagina aan. Later ook de bron voor
        een sollicitatie-chatwidget op de publieke website.
      </p>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Vraag</TableHead>
                <TableHead>Volgorde</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {questions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                    Geen interviewvragen.
                  </TableCell>
                </TableRow>
              )}
              {questions.map((q) => (
                <TableRow key={q.id}>
                  <TableCell>
                    <Badge variant="outline">{TYPE_LABELS[q.type]}</Badge>
                  </TableCell>
                  <TableCell className="text-foreground">
                    {q.text}
                    {q.category && <span className="ml-1 text-xs text-muted-foreground">({q.category})</span>}
                    {canEdit && (
                    <details className="mt-1.5">
                      <summary className="cursor-pointer text-xs text-primary">Bewerken</summary>
                      <form action={updateInterviewQuestion.bind(null, q.id)} className="mt-2 space-y-2">
                        <input type="hidden" name="type" value={q.type} />
                        <Input name="text" defaultValue={q.text} required aria-label="Vraag" />
                        <Input name="category" defaultValue={q.category ?? ''} placeholder="Categorie (optioneel)" aria-label="Categorie" />
                        <div className="flex items-center gap-3">
                          <Input name="stepOrder" type="number" defaultValue={q.stepOrder} className="w-24" aria-label="Volgorde" />
                          <label className="flex items-center gap-2 text-xs">
                            <input type="checkbox" name="scored" defaultChecked={q.scored} className="size-4" />
                            Gescoord
                          </label>
                        </div>
                        <div className="flex gap-2">
                          <Button type="submit" size="sm">Opslaan</Button>
                          <Button type="submit" size="sm" variant="ghost" className="text-destructive" formAction={deleteInterviewQuestion.bind(null, q.id)} formNoValidate>
                            Verwijderen
                          </Button>
                        </div>
                      </form>
                    </details>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{q.stepOrder}</TableCell>
                  <TableCell>
                    <Badge variant={q.active ? 'default' : 'secondary'}>{q.active ? 'Actief' : 'Inactief'}</Badge>
                  </TableCell>
                  <TableCell>
                    {canEdit && <InterviewQuestionToggle id={q.id} active={q.active} />}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {canEdit && <InterviewQuestionForm />}
      </div>
    </AdminShell>
  )
}
