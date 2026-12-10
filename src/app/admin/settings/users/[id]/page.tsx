/**
 * admin/settings/users/[id]/page.tsx
 * WAT:    Eén gebruiker bekijken en wijzigen (naam, e-mail, rol, status) — alleen super_admin.
 */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db, DB_MODE } from '@/lib/db'
import { requireSession } from '@/lib/auth'
import { SUPER_ADMIN_ROLES } from '@/lib/roles'
import { AdminShell } from '@/components/admin/AdminShell'
import { UserEditForm } from '@/components/admin/QuickAdminForms'
import { UserAccessLink } from '@/components/admin/UserAccessLink'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import { clients, profiles } from '../../../../../../drizzle/schema'

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super admin',
  hr_staff: 'HR-medewerker',
  recruiter: 'Recruiter',
  marketing: 'Marketing',
  client: 'Client (portal)',
  candidate: 'Kandidaat (portal)',
}

export default async function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession([...SUPER_ADMIN_ROLES])
  const { id } = await params
  if (DB_MODE === 'demo' || !/^[0-9a-f-]{36}$/i.test(id)) notFound()
  // Alleen veilige kolommen: geen wachtwoordhash of 2FA-geheim.
  const [user] = await db
    .select({
      id: profiles.id,
      fullName: profiles.fullName,
      email: profiles.email,
      role: profiles.role,
      active: profiles.active,
      clientId: profiles.clientId,
      lastLoginAt: profiles.lastLoginAt,
      createdAt: profiles.createdAt,
      totpEnabledAt: profiles.totpEnabledAt,
    })
    .from(profiles)
    .where(eq(profiles.id, id))
  if (!user) notFound()
  const [client] = user.clientId ? await db.select({ name: clients.name }).from(clients).where(eq(clients.id, user.clientId)) : []
  const isSelf = user.id === session.userId

  return (
    <AdminShell session={session}>
      <p className="mb-1 text-sm text-muted-foreground">
        <Link href="/admin/settings/users" className="hover:underline">
          Gebruikers &amp; rollen
        </Link>
      </p>
      <h1 className="mb-1 flex flex-wrap items-center gap-3 text-lg font-semibold text-foreground">
        {user.fullName}
        <Badge variant={user.active ? 'default' : 'secondary'}>{user.active ? 'Actief' : 'Inactief'}</Badge>
      </h1>
      <p className="mb-6 text-sm text-muted-foreground">{user.email}</p>

      <dl className="mb-6 grid max-w-xl grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg border border-border p-3">
          <dt className="text-muted-foreground">Rol</dt>
          <dd className="font-medium">{ROLE_LABELS[user.role] ?? user.role}</dd>
        </div>
        <div className="rounded-lg border border-border p-3">
          <dt className="text-muted-foreground">Sinds</dt>
          <dd className="font-medium">{formatDate(user.createdAt)}</dd>
        </div>
        <div className="rounded-lg border border-border p-3">
          <dt className="text-muted-foreground">Laatst ingelogd</dt>
          <dd className="font-medium">{user.lastLoginAt ? formatDate(user.lastLoginAt) : 'Nog niet'}</dd>
        </div>
        <div className="rounded-lg border border-border p-3">
          <dt className="text-muted-foreground">Tweestapsverificatie</dt>
          <dd className="font-medium">{user.totpEnabledAt ? 'Aan' : 'Uit'}</dd>
        </div>
        {client && (
          <div className="col-span-2 rounded-lg border border-border p-3">
            <dt className="text-muted-foreground">Client</dt>
            <dd className="font-medium">
              <Link href={`/admin/clients/${user.clientId}`} className="hover:underline">
                {client.name}
              </Link>
            </dd>
          </div>
        )}
      </dl>

      <div className="mb-8 flex flex-wrap items-start gap-3">
        {['hr_staff', 'recruiter', 'marketing'].includes(user.role) && (
          <Link href={`/admin/settings/users/${user.id}/access`} className="inline-flex h-8 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
            Toegang per onderdeel
          </Link>
        )}
        {user.active && !isSelf && <UserAccessLink id={user.id} />}
      </div>

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Bewerken</h2>
      <UserEditForm user={{ id: user.id, fullName: user.fullName, email: user.email, role: user.role, active: user.active }} isSelf={isSelf} />
    </AdminShell>
  )
}
