/**
 * admin/export/payroll/[id]/page.tsx
 * WAT:    Eén payroll-batch bekijken: de regels (kandidaten) en per regel het externe medewerker-ID aanpassen,
 *         zolang de batch nog niet is gedownload.
 */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Eye } from 'lucide-react'
import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { getPayrollBatchById, listPayrollBatchItems } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { QuickPayrollItemEdit } from '@/components/admin/QuickAuditPayroll'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/utils'

export default async function PayrollBatchPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAccess('export', 'read')
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const batch = await getPayrollBatchById(id)
  if (!batch) notFound()
  const items = await listPayrollBatchItems(id)
  const canEdit = atLeast((await getAccessMap(session)).export, 'edit') && batch.status === 'pending'

  return (
    <AdminShell session={session}>
      <p className="mb-1 text-sm text-muted-foreground">
        <Link href="/admin/export/payroll" className="hover:underline">
          Payroll export
        </Link>
      </p>
      <h1 className="mb-1 flex flex-wrap items-center gap-3 text-lg font-semibold text-foreground">
        Batch van {formatDate(batch.createdAt)}
        <Badge variant="outline">{batch.status}</Badge>
      </h1>
      <p className="mb-6 text-sm text-muted-foreground">
        {items.length} regels · formaat {batch.fileFormat.toUpperCase()}
        {batch.completedAt ? ` · gedownload ${formatDate(batch.completedAt)}` : ''}
        {batch.status !== 'pending' && ' · niet meer aan te passen'}
      </p>

      <div id="bewerken" className="scroll-mt-20 overflow-hidden rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kandidaat</TableHead>
              <TableHead>Functie</TableHead>
              <TableHead>Bedrijf</TableHead>
              <TableHead>Extern ID</TableHead>
              <TableHead className="text-right">Acties</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                  Deze batch bevat geen regels.
                </TableCell>
              </TableRow>
            )}
            {items.map((app) => {
              const name = `${app.candidate.firstName} ${app.candidate.lastName}`
              return (
                <TableRow key={app.itemId}>
                  <TableCell className="font-medium text-foreground">{name}</TableCell>
                  <TableCell className="text-muted-foreground">{app.positionApplied}</TableCell>
                  <TableCell className="text-muted-foreground">{app.company.name}</TableCell>
                  <TableCell className="text-muted-foreground">{app.externalEmployeeId ?? '—'}</TableCell>
                  <TableCell className="text-right">
                    <span className="inline-flex gap-1">
                      {canEdit && <QuickPayrollItemEdit itemId={app.itemId} name={name} externalId={app.externalEmployeeId} />}
                      <Button variant="ghost" size="icon-sm" title="Sollicitatie bekijken" nativeButton={false} render={<Link href={`/admin/applications/${app.id}`} aria-label={`${name} bekijken`} />}>
                        <Eye className="size-4" />
                      </Button>
                    </span>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </AdminShell>
  )
}
