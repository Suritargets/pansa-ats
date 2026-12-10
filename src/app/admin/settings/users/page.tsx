/**
 * admin/settings/users/page.tsx
 * WAT:    Gebruikers- en rollenbeheer — alleen super_admin.
 */

import Link from 'next/link'
import { Eye, Pencil } from 'lucide-react'
import { requireSession } from '@/lib/auth'
import { SUPER_ADMIN_ROLES } from '@/lib/roles'
import { listClients, listProfiles } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { UserForm } from '@/components/admin/UserForm'
import { UserRoleSelect } from '@/components/admin/UserRoleSelect'
import { UserActiveToggle } from '@/components/admin/UserActiveToggle'
import { UserAccessLink } from '@/components/admin/UserAccessLink'
import { Button } from '@/components/ui/button'
import { QuickUserEdit } from '@/components/admin/QuickAdminForms'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/utils'

export default async function UsersSettingsPage() {
  const session = await requireSession([...SUPER_ADMIN_ROLES])
  const [profiles, clients] = await Promise.all([listProfiles(), listClients()])

  return (
    <AdminShell session={session}>
      <h1 className="mb-6 text-lg font-semibold text-foreground">Gebruikers &amp; rollen ({profiles.length})</h1>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Naam</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sinds</TableHead>
                <TableHead className="text-right">Acties</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {profiles.map((p) => {
                const isSelf = p.id === session.userId
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium text-foreground">
                      {p.fullName}
                      {isSelf && <span className="ml-1 text-xs text-muted-foreground">(jij)</span>}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{p.email}</TableCell>
                    <TableCell>
                      <UserRoleSelect id={p.id} role={p.role} disabled={isSelf} />
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.active ? 'default' : 'secondary'}>{p.active ? 'Actief' : 'Inactief'}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(p.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <span className="inline-flex gap-1">
                        <QuickUserEdit user={{ id: p.id, fullName: p.fullName, email: p.email, role: p.role, active: p.active }} isSelf={isSelf} />
                        <Button variant="ghost" size="icon-sm" title="Details" nativeButton={false} render={<Link href={`/admin/settings/users/${p.id}`} aria-label={`${p.fullName} bekijken`} />}>
                          <Eye className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon-sm" title="Volledig bewerken" nativeButton={false} render={<Link href={`/admin/settings/users/${p.id}#bewerken`} aria-label={`${p.fullName} bewerken`} />}>
                          <Pencil className="size-4" />
                        </Button>
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-start gap-1">
                        <UserActiveToggle id={p.id} active={p.active} disabled={isSelf} />
                        {p.active && !isSelf && <UserAccessLink id={p.id} />}
                        {['hr_staff', 'recruiter', 'marketing'].includes(p.role) && (
                          <Link href={`/admin/settings/users/${p.id}/access`} className="inline-flex h-7 items-center rounded-lg px-2.5 text-sm font-medium hover:bg-muted">
                            Toegang
                          </Link>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>

        <UserForm clients={clients} />
      </div>
    </AdminShell>
  )
}
