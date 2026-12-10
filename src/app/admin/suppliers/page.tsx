import Link from 'next/link'
import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { listSuppliers } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { SuppliersTable } from '@/components/admin/SuppliersTable'
import { ListSearchBox } from '@/components/admin/ListSearchBox'
import { Button } from '@/components/ui/button'

export default async function SuppliersPage({ searchParams }: { searchParams: Promise<{ search?: string }> }) {
  const session = await requireAccess('suppliers', 'read')
  const { search } = await searchParams
  const suppliers = await listSuppliers(search)

  return (
    <AdminShell session={session}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-foreground">Leverancier/Relatie ({suppliers.length})</h1>
        <div className="flex items-center gap-3">
          <ListSearchBox placeholder="Zoek op naam..." />
          <Button nativeButton={false} render={<Link href="/admin/suppliers/new" />}>Nieuwe leverancier</Button>
        </div>
      </div>
      <SuppliersTable suppliers={suppliers} canEdit={atLeast((await getAccessMap(session)).suppliers, 'edit')} />
    </AdminShell>
  )
}
