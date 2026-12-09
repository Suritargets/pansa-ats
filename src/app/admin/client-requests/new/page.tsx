import { requireSession } from '@/lib/auth'
import { STAFF_ROLES } from '@/lib/roles'
import { listClients, listJobCategories } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { PageHeader } from '@/components/admin/PageHeader'
import { NewVacancyForm } from '@/components/admin/NewVacancyForm'

export default async function NewVacancyPage() {
  const session = await requireSession([...STAFF_ROLES])
  const [clients, categories] = await Promise.all([listClients(), listJobCategories()])
  return (
    <AdminShell session={session}>
      <PageHeader title="Nieuwe vacature" subtitle="Plaats een vacature namens een client" />
      <NewVacancyForm
        clients={clients.map((c) => ({ id: c.id, name: c.name }))}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      />
    </AdminShell>
  )
}
