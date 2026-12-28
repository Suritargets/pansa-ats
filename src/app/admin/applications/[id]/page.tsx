/**
 * admin/applications/[id]/page.tsx
 * WAT:    Detailpagina van één sollicitatie ("profile sketch") binnen de admin-shell.
 */

import { CandidatePhotoControl } from '@/components/admin/CandidatePhotoControl'
import { ApplicationTrainings } from '@/components/admin/ApplicationTrainings'
import { getClientLanguageSettings } from '@/lib/portal-lang'
import { notFound } from 'next/navigation'
import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { PHOTO_ROLES } from '@/lib/roles'
import {
  getApplicationById,
  listApplicationDocuments,
  listAssessments,
  listMedicalExams,
  listApplicationShares,
  listContracts,
  listEmergencyContacts,
  listInterviewQuestions,
  listInterviews,
  listOnboardingProgress,
  listOptionalOnboardingStepIds,
  listOnboardingStepTemplates,
  listReferenceChecks,
  listShareableClientsForApplication,
  listStatusHistory,
  listCandidatePhotoIds,
  listTrainings,
  listCandidateTrainingProgress,
  getCandidateAccount,
} from '@/services/queries'
import { buildDossierIndex, buildPreEmploymentChecklist } from '@/lib/dossier'
import { AdminShell } from '@/components/admin/AdminShell'
import { listFormAnswers } from '@/services/form-answers'
import { ProfileSketch } from '@/components/admin/ProfileSketch'
import { CandidateAccountPanel } from '@/components/admin/CandidateAccountPanel'

export default async function ApplicationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAccess('applications', 'read')
  const canChangeStatus = atLeast((await getAccessMap(session)).applications, 'edit')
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
    optionalStepIds,
    shareableClients,
    shares,
    statusHistory,
    allTrainings,
    trainingProgress,
    extraAnswers,
    assessments,
    medicalExams,
  ] = await Promise.all([
    listApplicationDocuments(id),
    listInterviews(id),
    listInterviewQuestions(),
    listReferenceChecks(id),
    listContracts(id),
    listEmergencyContacts(application.candidateId),
    listOnboardingStepTemplates(application.companyId),
    listOnboardingProgress(id),
    listOptionalOnboardingStepIds().then((s) => [...s]),
    listShareableClientsForApplication(id),
    listApplicationShares(id),
    listStatusHistory(id),
    listTrainings(),
    listCandidateTrainingProgress(id),
    listFormAnswers('application', id),
    listAssessments(id),
    listMedicalExams(id),
  ])
  // Talen van de klantzone per client (voor het delen-paneel).
  const clientIds = [...new Set([...shareableClients.map((c) => c.id), ...shares.map((s) => s.client.id)])]
  const clientLanguages: Record<string, string[]> = {}
  await Promise.all(clientIds.map(async (cid) => { clientLanguages[cid] = (await getClientLanguageSettings(cid)).languages }))

  const dossierItems = buildDossierIndex({
    candidate: application.candidate,
    documents,
    interviews,
    referenceChecks,
    contracts,
    emergencyContacts,
    onboardingSteps,
    onboardingProgress,
    medicalExams,
  })
  const preEmployment = buildPreEmploymentChecklist(application.candidate, documents, medicalExams)
  // Een recruiter beoordeelt maar beheert geen logins: alleen super_admin en hr_staff zien het portaal-kaartje.
  const canManageAccount = session.role === 'super_admin' || session.role === 'hr_staff'
  const canSeePhoto = (PHOTO_ROLES as readonly string[]).includes(session.role)
  const photoIds = canSeePhoto ? await listCandidatePhotoIds() : []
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
        trainingPanel={
          <ApplicationTrainings
            applicationId={application.id}
            trainings={allTrainings.map((t) => ({ id: t.id, title: t.title, standard: t.standard }))}
            progress={trainingProgress.map((p) => ({ trainingId: p.trainingId, title: p.training.title, status: p.status }))}
          />
        }
        photoSrc={canSeePhoto && photoIds.includes(application.candidate.id) ? `/api/candidate-photo/${application.candidate.id}` : null}
        photoControl={
          canSeePhoto ? (
            <CandidatePhotoControl candidateId={application.candidate.id} applicationId={application.id} hasPhoto={photoIds.includes(application.candidate.id)} />
          ) : undefined
        }
        extraAnswers={extraAnswers}
        canChangeStatus={canChangeStatus}
        application={application}
        documents={documents}
        interviews={interviews}
        interviewQuestions={interviewQuestions}
        referenceChecks={referenceChecks}
        assessments={assessments}
        medicalExams={medicalExams}
        contracts={contracts}
        emergencyContacts={emergencyContacts}
        onboardingSteps={onboardingSteps}
        onboardingProgress={onboardingProgress}
        optionalStepIds={optionalStepIds}
        shareableClients={shareableClients}
        shares={shares}
        clientLanguages={clientLanguages}
        statusHistory={statusHistory}
        dossierItems={dossierItems}
        preEmployment={preEmployment}
      />
    </AdminShell>
  )
}
