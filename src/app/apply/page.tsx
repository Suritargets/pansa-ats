/**
 * apply/page.tsx
 * WAT:    Publieke sollicitatiepagina in de voorpagina-stijl. Laadt companies + functiecategorieën server-side.
 */

import { ApplicationForm } from '@/components/candidate/ApplicationForm'
import { RegistrationShell } from '@/components/landing/RegistrationShell'
import { listFormQuestions } from '@/services/form-answers'
import { listCompanies, listJobCategories } from '@/services/queries'

export default async function ApplyPage() {
  const [companies, jobCategories, customQuestions] = await Promise.all([listCompanies(), listJobCategories(), listFormQuestions('apply')])

  return (
    <RegistrationShell
      mode="werkzoeken"
      eyebrow="Werken bij Pansa"
      title="Registreren en solliciteren"
      intro="Nieuw bij Pansa? Vul het registratieformulier in om je te registreren en te solliciteren bij Pansa Group of Companies."
    >
      <div>
        <ApplicationForm mode="public" companies={companies} jobCategories={jobCategories} customQuestions={customQuestions} />
      </div>
    </RegistrationShell>
  )
}
