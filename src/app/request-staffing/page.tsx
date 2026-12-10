/**
 * request-staffing/page.tsx
 * WAT:    Publieke vacature-aanvraag — voor bedrijven zonder klantportaal-account.
 *         Landt in dezelfde inbox als de ingelogde versie (/admin/client-requests).
 */

import { listFormQuestions } from '@/services/form-answers'
import { listInterviewQuestions, listJobCategories } from '@/services/queries'
import { RegistrationShell } from '@/components/landing/RegistrationShell'
import { PublicVacancyRequestForm } from '@/components/client/PublicVacancyRequestForm'

export default async function RequestStaffingPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  const { saved, error } = await searchParams
  const [jobCategories, workExperienceQuestions, customQuestions] = await Promise.all([
    listJobCategories(),
    listInterviewQuestions('work_experience'),
    listFormQuestions('staffing'),
  ])
  const scopeCategories = [...new Set(workExperienceQuestions.map((q) => q.category ?? q.text))]

  return (
    <RegistrationShell
      mode="bedrijven"
      eyebrow="Voor bedrijven"
      title="Bedrijf registreren en personeel aanvragen"
      intro="Registreer je bedrijf en vraag gekwalificeerd personeel aan bij Pansa Group of Companies — we nemen na ontvangst contact met je op."
    >
      <div>
        <PublicVacancyRequestForm
          jobCategories={jobCategories}
          scopeCategories={scopeCategories}
          customQuestions={customQuestions}
          saved={saved === '1'}
          error={error === '1'}
          redirectTo="/request-staffing"
        />
      </div>
    </RegistrationShell>
  )
}
