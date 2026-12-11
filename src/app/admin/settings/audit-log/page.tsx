/**
 * admin/settings/audit-log/page.tsx
 * WAT:    Audit-log viewer — laatste 200 events, filterbaar op action. Alleen super_admin.
 */

import { requireAccess } from '@/lib/access'
import { listAuditLog } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { AuditDetail } from '@/components/admin/QuickAuditPayroll'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/utils'

const ENTITY_ROUTES: Record<string, string> = {
  application: '/admin/applications',
  candidate: '/admin/candidates',
  client: '/admin/clients',
  supplier: '/admin/suppliers',
  service_agreement: '/admin/agreements',
  client_vacancy_request: '/admin/client-requests',
  profile: '/admin/settings/users',
  payroll_batch: '/admin/export/payroll',
}

export default async function AuditLogPage({ searchParams }: { searchParams: Promise<{ action?: string }> }) {
  const session = await requireAccess('settings', 'read')
  const { action } = await searchParams
  const events = await listAuditLog({ action: action || undefined })

  return (
    <AdminShell session={session}>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">Audit-log ({events.length})</h1>
        <form className="flex items-center gap-2">
          <Input name="action" defaultValue={action} placeholder="Filter op action (bv. login, application_status_changed)" className="w-80" />
          <Button type="submit" variant="outline" size="sm">Filteren</Button>
        </form>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Wanneer</TableHead>
              <TableHead>Wie</TableHead>
              <TableHead>Actie</TableHead>
              <TableHead>Entiteit</TableHead>
              <TableHead>Details</TableHead>
              <TableHead className="text-right">Acties</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">
                  Geen events gevonden.
                </TableCell>
              </TableRow>
            )}
            {events.map((event) => (
              <TableRow key={event.id}>
                <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(event.createdAt)}</TableCell>
                <TableCell className="text-foreground">{event.actorEmail ?? '—'}</TableCell>
                <TableCell>
                  <Badge variant="outline">{event.action}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {event.entityType ? `${event.entityType} · ${event.entityId ?? '—'}` : '—'}
                </TableCell>
                <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                  {event.metadata ? JSON.stringify(event.metadata) : ''}
                </TableCell>
                <TableCell className="text-right">
                  <AuditDetail
                    event={{
                      id: event.id,
                      when: formatDate(event.createdAt),
                      actor: event.actorEmail,
                      action: event.action,
                      entityType: event.entityType,
                      entityId: event.entityId,
                      entityHref: event.entityType && event.entityId && ENTITY_ROUTES[event.entityType] && /^[0-9a-f-]{36}$/i.test(event.entityId) ? `${ENTITY_ROUTES[event.entityType]}/${event.entityId}` : null,
                      metadata: event.metadata ? JSON.stringify(event.metadata, null, 2) : null,
                    }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AdminShell>
  )
}
