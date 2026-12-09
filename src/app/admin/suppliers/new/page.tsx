import { requireAccess } from '@/lib/access'
import { AdminShell } from '@/components/admin/AdminShell'
import { SupplierForm } from '@/components/admin/SupplierForm'

export default async function NewSupplierPage() {
  const session = await requireAccess('suppliers', 'read')

  return (
    <AdminShell session={session}>
      <h1 className="mb-6 text-lg font-semibold text-foreground">Nieuwe leverancier</h1>
      <SupplierForm />
    </AdminShell>
  )
}
