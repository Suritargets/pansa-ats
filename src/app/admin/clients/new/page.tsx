import { requireAccess } from '@/lib/access'
import { AdminShell } from '@/components/admin/AdminShell'
import { ClientForm } from '@/components/admin/ClientForm'

export default async function NewClientPage() {
  const session = await requireAccess('clients', 'read')

  return (
    <AdminShell session={session}>
      <h1 className="mb-6 text-lg font-semibold text-foreground">Nieuwe client</h1>
      <ClientForm />
    </AdminShell>
  )
}
