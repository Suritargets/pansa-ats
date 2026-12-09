import Link from 'next/link'
import { Code2, Plus } from 'lucide-react'
import { PageHeader } from '@/components/admin/PageHeader'
import { requireSession } from '@/lib/auth'
import { STAFF_ROLES, SUPER_ADMIN_ROLES } from '@/lib/roles'
import { listVacancyRequests } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { VacancyRequestActions } from '@/components/admin/VacancyRequestActions'
import { ListSearchBox } from '@/components/admin/ListSearchBox'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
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
  const session = await requireSession([...STAFF_ROLES])
  const { search } = await searchParams
  const requests = await listVacancyRequests(search)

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
                <TableCell className="text-muted-foreground">{formatDate(req.createdAt)}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" nativeButton={false} render={<Link href={`/admin/client-requests/${req.id}`} />}>
                      Details
                    </Button>
                    <VacancyRequestActions requestId={req.id} status={req.status} />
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
