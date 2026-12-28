import Link from 'next/link'
import { Code2, Eye, Plus } from 'lucide-react'
import { PageHeader } from '@/components/admin/PageHeader'
import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { QuickRequestEdit } from '@/components/admin/QuickAdminForms'
import { SUPER_ADMIN_ROLES } from '@/lib/roles'
import { listJobCategories, listVacancyRequests } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { VacancyRequestActions } from '@/components/admin/VacancyRequestActions'
import { ListSearchBox } from '@/components/admin/ListSearchBox'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ageLevel, daysSince, REQUEST_LONG_DAYS, REQUEST_WARN_DAYS } from '@/lib/stalled'
import { formatDate } from '@/lib/utils'
import type { VacancyRequestStatus } from '@/types/database'

const STATUS_LABELS: Record<VacancyRequestStatus, string> = {
  submitted: 'Verstuurd',
  reviewing: 'In behandeling',
  approved: 'Goedgekeurd',
  fulfilled: 'Vervuld',
  rejected: 'Afgewezen',
}

export default async function ClientRequestsAdminPage({ searchParams }: { searchParams: Promise<{ search?: string }> }) {
  const session = await requireAccess('clientzone', 'read')
  const { search } = await searchParams
  const [requests, access] = await Promise.all([listVacancyRequests(search), getAccessMap(session)])
  const canEdit = atLeast(access.clientzone, 'edit')
  const jobCategories = canEdit ? (await listJobCategories()).map((c) => ({ id: c.id, name: c.name })) : []

  return (
    <AdminShell session={session}>
      <PageHeader title="Vacatures" subtitle="Beheer alle openstaande personeelsaanvragen van clients" count={requests.length}>
        <ListSearchBox placeholder="Zoek op client..." />
        {SUPER_ADMIN_ROLES.includes(session.role as (typeof SUPER_ADMIN_ROLES)[number]) && (
          <Button variant="outline" nativeButton={false} render={<Link href="/admin/settings/embed" />}>
            <Code2 className="size-4" />
            Aanvraagformulier embedden
          </Button>
        )}
        <Button nativeButton={false} render={<Link href="/admin/client-requests/new" />}>
          <Plus className="size-4" />
          Nieuwe vacature
        </Button>
      </PageHeader>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client</TableHead>
              <TableHead>Req# / RFP-ID#</TableHead>
              <TableHead>Functie</TableHead>
              <TableHead>Aantal</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Datum</TableHead>
              <TableHead>Actie</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-6 text-center text-muted-foreground">
                  Geen vacature-aanvragen.
                </TableCell>
              </TableRow>
            )}
            {requests.map((req) => (
              <TableRow key={req.id}>
                <TableCell className="font-medium text-foreground">
                  <Link href={`/admin/client-requests/${req.id}`} className="hover:underline">{req.client.name}</Link>
                </TableCell>
                <TableCell className="text-muted-foreground">{req.referenceNumber ?? '—'}</TableCell>
                <TableCell className="text-muted-foreground">
                  {req.jobCategory?.name ?? '—'}
                  {req.jobScope.length > 0 && (
                    <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                      {req.jobScope.map((entry, i) => (
                        <li key={i}>
                          <span className="font-medium text-foreground">{entry.category}:</span> {entry.requirement}
                        </li>
                      ))}
                    </ul>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">{req.quantity}</TableCell>
                <TableCell>
                  <Badge variant="outline">{STATUS_LABELS[req.status]}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatDate(req.createdAt)}
                  {req.status === 'submitted' && (() => {
                    const days = daysSince(req.createdAt)
                    const level = ageLevel(days, REQUEST_WARN_DAYS, REQUEST_LONG_DAYS)
                    return level === 'ok' ? null : (
                      <Badge variant={level === 'long' ? 'destructive' : 'secondary'} className="ml-2 tabular-nums" title="Nog niet in behandeling genomen">
                        {days} d open
                      </Badge>
                    )
                  })()}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    {(() => {
                      const lite = { id: req.id, clientName: req.client.name, status: req.status, quantity: req.quantity, referenceNumber: req.referenceNumber, notes: req.notes, jobCategoryId: req.jobCategoryId }
                      return (
                        <span className="inline-flex gap-1">
                          {canEdit && <QuickRequestEdit request={lite} />}
                          <Button variant="ghost" size="icon-sm" title="Details" nativeButton={false} render={<Link href={`/admin/client-requests/${req.id}`} aria-label={`${req.client.name} bekijken`} />}>
                            <Eye className="size-4" />
                          </Button>
                          {canEdit && <QuickRequestEdit request={lite} jobCategories={jobCategories} full />}
                        </span>
                      )
                    })()}
                    {canEdit && <VacancyRequestActions requestId={req.id} status={req.status} />}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AdminShell>
  )
}
