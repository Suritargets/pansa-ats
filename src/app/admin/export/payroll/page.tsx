import Link from 'next/link'
import { Download, Eye, Pencil } from 'lucide-react'
import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { PayrollBatchDelete } from '@/components/admin/QuickAuditPayroll'
import { listPayrollBatches } from '@/services/queries'
import { createPayrollBatch } from '@/services/payroll'
import { AdminShell } from '@/components/admin/AdminShell'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/utils'

export default async function PayrollExportPage() {
  const session = await requireAccess('export', 'read')
  const batches = await listPayrollBatches()
  const canEdit = atLeast((await getAccessMap(session)).export, 'edit')

  return (
    <AdminShell session={session}>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">Payroll export</h1>
        {canEdit && (
          <form action={createPayrollBatch}>
            <Button type="submit">Nieuwe batch (actief geplaatste kandidaten)</Button>
          </form>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Aangemaakt</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Formaat</TableHead>
              <TableHead className="text-right">Acties</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {batches.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-6 text-center text-muted-foreground">
                  Nog geen exportbatches.
                </TableCell>
              </TableRow>
            )}
            {batches.map((batch) => (
              <TableRow key={batch.id}>
                <TableCell className="text-muted-foreground">{formatDate(batch.createdAt)}</TableCell>
                <TableCell>
                  <Badge variant="outline">{batch.status}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground uppercase">{batch.fileFormat}</TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1">
                    <Button variant="ghost" size="icon-sm" title="Details" nativeButton={false} render={<Link href={`/admin/export/payroll/${batch.id}`} aria-label="Batch bekijken" />}>
                      <Eye className="size-4" />
                    </Button>
                    {canEdit && batch.status === 'pending' && (
                      <Button variant="ghost" size="icon-sm" title="Extern ID's bewerken" nativeButton={false} render={<Link href={`/admin/export/payroll/${batch.id}#bewerken`} aria-label="Batch bewerken" />}>
                        <Pencil className="size-4" />
                      </Button>
                    )}
                    <Button variant="secondary" size="sm" nativeButton={false} render={<a href={`/api/export/${batch.id}`} />}>
                      <Download className="size-4" />
                      Downloaden
                    </Button>
                    {canEdit && batch.status === 'pending' && <PayrollBatchDelete id={batch.id} />}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AdminShell>
  )
}
