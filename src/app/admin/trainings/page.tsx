import Link from 'next/link'
import { Eye, Pencil } from 'lucide-react'
import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { Button } from '@/components/ui/button'
import { QuickProgressEdit, QuickTrainingEdit } from '@/components/admin/QuickWorkForms'
import { listAllTrainingProgress, listTrainings } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { TrainingForm } from '@/components/admin/TrainingForm'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { TrainingProgressStatus } from '@/types/database'

const STATUS_LABELS: Record<TrainingProgressStatus, string> = {
  not_started: 'Nog niet gestart',
  in_progress: 'Bezig',
  completed: 'Voltooid',
  failed: 'Niet gehaald',
}

export default async function TrainingsPage() {
  const session = await requireAccess('trainings', 'read')
  const [trainings, progress] = await Promise.all([listTrainings(), listAllTrainingProgress()])
  const canEdit = atLeast((await getAccessMap(session)).trainings, 'edit')

  return (
    <AdminShell session={session}>
      <h1 className="mb-6 text-lg font-semibold text-foreground">Trainingen</h1>

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Catalogus ({trainings.length})
          </h2>
          <ul className="mb-6 space-y-2">
            {trainings.length === 0 && <p className="text-sm text-muted-foreground">Nog geen trainingen.</p>}
            {trainings.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm">
                <div className="min-w-0">
                  <Link href={`/admin/trainings/${t.id}`} className="font-medium text-foreground hover:underline">
                    {t.title}
                  </Link>
                  {t.standard && <p className="text-xs text-muted-foreground">{t.standard}</p>}
                </div>
                <span className="inline-flex shrink-0 gap-1">
                  {canEdit && <QuickTrainingEdit training={t} />}
                  <Button variant="ghost" size="icon-sm" title="Details" nativeButton={false} render={<Link href={`/admin/trainings/${t.id}`} aria-label={`${t.title} bekijken`} />}>
                    <Eye className="size-4" />
                  </Button>
                  {canEdit && (
                    <Button variant="ghost" size="icon-sm" title="Volledig bewerken" nativeButton={false} render={<Link href={`/admin/trainings/${t.id}#bewerken`} aria-label={`${t.title} bewerken`} />}>
                      <Pencil className="size-4" />
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {canEdit && <TrainingForm />}
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Voortgang per kandidaat
          </h2>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kandidaat</TableHead>
                  <TableHead>Training</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Acties</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {progress.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="py-6 text-center text-muted-foreground">
                      Nog geen voortgang geregistreerd.
                    </TableCell>
                  </TableRow>
                )}
                {progress.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Link href={`/admin/applications/${p.applicationId}`} className="font-medium text-foreground hover:underline">
                        {p.application.candidate.firstName} {p.application.candidate.lastName}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{p.training.title}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{STATUS_LABELS[p.status]}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="inline-flex gap-1">
                        {canEdit && (
                          <QuickProgressEdit
                            applicationId={p.applicationId}
                            trainingId={p.trainingId}
                            name={`${p.application.candidate.firstName} ${p.application.candidate.lastName}`}
                            trainingTitle={p.training.title}
                            status={p.status}
                            score={p.score}
                          />
                        )}
                        <Button variant="ghost" size="icon-sm" title="Sollicitatie bekijken" nativeButton={false} render={<Link href={`/admin/applications/${p.applicationId}`} aria-label={`${p.application.candidate.firstName} ${p.application.candidate.lastName} bekijken`} />}>
                          <Eye className="size-4" />
                        </Button>
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </AdminShell>
  )
}
