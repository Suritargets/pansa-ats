/**
 * admin/trainings/[id]/page.tsx
 * WAT:    Eén training bekijken en wijzigen: gegevens, kandidaten met voortgang en het bewerkformulier.
 */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { getTraining, listProgressForTraining } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { TrainingEditForm } from '@/components/admin/QuickWorkForms'
import { Badge } from '@/components/ui/badge'
import type { TrainingProgressStatus } from '@/types/database'

const STATUS_LABELS: Record<TrainingProgressStatus, string> = {
  not_started: 'Nog niet gestart',
  in_progress: 'Bezig',
  completed: 'Voltooid',
  failed: 'Niet gehaald',
}

export default async function TrainingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAccess('trainings', 'read')
  const { id } = await params
  const training = await getTraining(id)
  if (!training) notFound()
  const [progress, access] = await Promise.all([listProgressForTraining(id), getAccessMap(session)])
  const canEdit = atLeast(access.trainings, 'edit')

  return (
    <AdminShell session={session}>
      <p className="mb-1 text-sm text-muted-foreground">
        <Link href="/admin/trainings" className="hover:underline">
          Trainingen
        </Link>
      </p>
      <h1 className="mb-1 text-lg font-semibold text-foreground">{training.title}</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        {[training.standard, training.durationHours ? `${training.durationHours} uur` : null].filter(Boolean).join(' · ') || 'Geen standaard of duur opgegeven'}
      </p>
      {training.description && <p className="mb-6 max-w-2xl whitespace-pre-line text-sm text-foreground">{training.description}</p>}

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Voortgang ({progress.length})</h2>
      {progress.length === 0 ? (
        <p className="mb-8 text-sm text-muted-foreground">Nog geen kandidaten bij deze training.</p>
      ) : (
        <ul className="mb-8 max-w-xl space-y-2">
          {progress.map((p) => (
            <li key={p.id} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm">
              <Link href={`/admin/applications/${p.applicationId}`} className="font-medium text-foreground hover:underline">
                {p.firstName} {p.lastName}
              </Link>
              <span className="flex items-center gap-2">
                {p.score && <span className="text-xs text-muted-foreground">score {p.score}</span>}
                <Badge variant="outline">{STATUS_LABELS[p.status]}</Badge>
              </span>
            </li>
          ))}
        </ul>
      )}

      {canEdit ? (
        <>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Bewerken</h2>
          <TrainingEditForm training={training} canDelete={progress.length === 0} />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Je hebt alleen leesrechten voor trainingen.</p>
      )}
    </AdminShell>
  )
}
