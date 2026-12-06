/**
 * admin/applications/[id]/page.tsx
 * WAT:    Detailpagina van één sollicitatie ("profile sketch") binnen de admin-shell.
 */

import { notFound } from 'next/navigation'
import { requireSession } from '@/lib/auth'
import { STAFF_ROLES } from '@/lib/roles'
import {
  getApplicationById,
  listApplicationDocuments,
  listApplicationShares,
  listCandidateTrainingProgress,
  listContracts,
  listEmergencyContacts,
  listInterviewQuestions,
  listInterviews,
  listOnboardingProgress,
  listOnboardingStepTemplates,
  listReferenceChecks,
  listShareableClientsForApplication,
  listStatusHistory,
  listTrainings,
  getCandidateAccount,
} from '@/services/queries'
import { buildDossierIndex, buildPreEmploymentChecklist } from '@/lib/dossier'
import { AdminShell } from '@/components/admin/AdminShell'
import { ProfileSketch } from '@/components/admin/ProfileSketch'
import { CandidateAccountPanel } from '@/components/admin/CandidateAccountPanel'

export default async function ApplicationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession([...STAFF_ROLES])
  const { id } = await params

  const application = await getApplicationById(id)
  if (!application) notFound()

  const [
    documents,
    interviews,
    interviewQuestions,
    referenceChecks,
    contracts,
    emergencyContacts,
    onboardingSteps,
    onboardingProgress,
    trainings,
    trainingProgress,
    shareableClients,
    shares,
    statusHistory,
  ] = await Promise.all([
    listApplicationDocuments(id),
    listInterviews(id),
    listInterviewQuestions(),
    listReferenceChecks(id),
    listContracts(id),
    listEmergencyContacts(application.candidateId),
    listOnboardingStepTemplates(application.companyId),
    listOnboardingProgress(id),
    listTrainings(),
    listCandidateTrainingProgress(id),
    listShareableClientsForApplication(id),
    listApplicationShares(id),
    listStatusHistory(id),
  ])

  const dossierItems = buildDossierIndex({
    candidate: application.candidate,
    documents,
    interviews,
    referenceChecks,
    contracts,
    emergencyContacts,
    onboardingSteps,
    onboardingProgress,
  })
  const preEmployment = buildPreEmploymentChecklist(application.candidate, documents)
  // Een recruiter beoordeelt maar beheert geen logins: alleen super_admin en hr_staff zien het portaal-kaartje.
  const canManageAccount = session.role === 'super_admin' || session.role === 'hr_staff'
  const candidateAccount = canManageAccount ? await getCandidateAccount(application.candidate.id) : null

  return (
    <AdminShell session={session}>
      <ProfileSketch
        accountPanel={
          canManageAccount ? (
            <CandidateAccountPanel
              candidateId={application.candidate.id}
              applicationId={application.id}
              candidateEmail={application.candidate.email}
              account={candidateAccount}
            />
          ) : undefined
        }
        application={application}
        documents={documents}
        interviews={interviews}
        interviewQuestions={interviewQuestions}
        referenceChecks={referenceChecks}
        contracts={contracts}
        emergencyContacts={emergencyContacts}
        onboardingSteps={onboardingSteps}
        onboardingProgress={onboardingProgress}
        trainings={trainings}
        trainingProgress={trainingProgress}
        shareableClients={shareableClients}
        shares={shares}
        statusHistory={statusHistory}
        dossierItems={dossierItems}
        preEmployment={preEmployment}
      />
    </AdminShell>
  )
}
