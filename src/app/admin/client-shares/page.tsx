import Link from 'next/link'
import { Eye } from 'lucide-react'
import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { Button } from '@/components/ui/button'
import { UnshareButton } from '@/components/admin/QuickMoreForms'
import { listAllShares } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/utils'

export default async function ClientSharesPage() {
  const session = await requireAccess('clientzone', 'read')
  const shares = await listAllShares()
  const canEdit = atLeast((await getAccessMap(session)).clientzone, 'edit')

  return (
    <AdminShell session={session}>
      <h1 className="mb-4 text-lg font-semibold text-foreground">Gedeelde profielen ({shares.length})</h1>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kandidaat</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Gedeeld op</TableHead>
              <TableHead>Feedback</TableHead>
              <TableHead className="text-right">Acties</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shares.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                  Nog geen profielen gedeeld.
                </TableCell>
              </TableRow>
            )}
            {shares.map((share) => (
              <TableRow key={share.id}>
                <TableCell>
                  <Link href={`/admin/applications/${share.applicationId}`} className="font-medium text-foreground hover:underline">
                    {share.application.candidate.firstName} {share.application.candidate.lastName}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">{share.client.name}</TableCell>
                <TableCell className="text-muted-foreground">{formatDate(share.sharedAt)}</TableCell>
                <TableCell className="text-muted-foreground">{share.clientFeedback || '—'}</TableCell>
                <TableCell className="text-right">
                  <span className="inline-flex gap-1">
                    <Button variant="ghost" size="icon-sm" title="Sollicitatie bekijken" nativeButton={false} render={<Link href={`/admin/applications/${share.applicationId}`} aria-label={`${share.application.candidate.firstName} ${share.application.candidate.lastName} bekijken`} />}>
                      <Eye className="size-4" />
                    </Button>
                    {canEdit && <UnshareButton shareId={share.id} applicationId={share.applicationId} name={`${share.application.candidate.firstName} ${share.application.candidate.lastName}`} />}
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
