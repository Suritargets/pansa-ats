'use server'

/**
 * applications.ts
 * WAT:    Server Actions rond sollicitaties: aanmaken (online + digitalisering),
 *         document-upload, status wijzigen.
 * WAAROM: Draait server-side (Drizzle + Vercel Blob), aanroepbaar vanuit client components
 *         zonder een aparte API-route.
 */

import { revalidatePath } from 'next/cache'
import { and, desc, eq, notInArray, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { listFormQuestions, saveFormAnswers } from '@/services/form-answers'
import { validateAnswers } from '@/lib/form-questions'
import { createUploadToken, verifyUploadToken } from '@/lib/auth'
import { checkAccess, requireAccess } from '@/lib/access'
import { uploadDocument } from '@/lib/blob'
import { logAuditEvent } from '@/lib/audit'
import { dispatchWebhookEvent } from '@/lib/webhooks'
import { enqueueMail } from '@/lib/mail'
import { sanitizeCoi } from '@/constants/coi'
import { SNIFFED_MIME, sanitizeFileName, sniffFile } from '@/lib/file-sniff'
import { isThrottledSubmission } from '@/lib/submit-throttle'
import { DUPLICATE_APPLICATION, INVALID_ANSWERS, type ServiceResult } from '@/lib/service-result'

const MAX_DOCUMENT_SIZE_BYTES = 8 * 1024 * 1024
// Wat een sollicitant zelf mag uploaden (met uploadToken). Dossierstukken die HR verifieert of
// aanmaakt (medische keuring, SOR, getekend contract, ...) kunnen alleen met een staff-sessie.
const APPLICANT_DOCUMENT_KINDS: DocumentKind[] = [
  'cv',
  'handwritten_scan',
  'id_document',
  'certificate',
  'diploma',
  'police_clearance',
  'drivers_license',
  'photo_family_docs',
  'other',
]
import {
  applicationDocuments,
  applications,
  applicationStatusHistory,
  candidates,
  type ApplicationSource,
  type ApplicationStatus,
  type CommunityOfInterest,
  type DocumentKind,
  type EducationEntry,
  type Gender,
  type MaritalStatus,
  type PriorTrainingEntry,
  type WorkHistoryEntry,
} from '../../drizzle/schema'

export interface NewApplicationInput {
  companyId: string
  jobCategoryId?: string
  positionApplied: string
  source: ApplicationSource
  coverNote?: string
  /** Honeypot: een verborgen veld dat mensen leeg laten. Gevuld = bot. */
  website?: string
  /** Antwoorden op eigen formuliervragen, per vraag-id (alleen publiek formulier). */
  extraAnswers?: Record<string, string>
  candidate: {
    /** Nummer van het papieren registratieformulier — alleen gebruikt bij digitaliseren door staff. */
    registrationNumber?: string
    firstName: string
    lastName: string
    email?: string
    phone?: string
    dateOfBirth?: string
    birthPlace?: string
    address?: string
    residence?: string
    district?: string
    originVillage?: string
    traditionalAuthority?: string
    idNumber?: string
    nationality?: string
    maritalStatus?: MaritalStatus
    gender?: Gender
    religion?: string
    ethnicGroup?: string
    hasJusticeRecord?: boolean
    justiceRecordReason?: string
    hasDriversLicense?: boolean
    driversLicenseCategory?: string
    policeClearanceDate?: string
    communityOfInterest?: CommunityOfInterest
    education?: EducationEntry[]
    priorTrainings?: PriorTrainingEntry[]
    workHistory?: WorkHistoryEntry[]
    workedSimilarCompanyBefore?: boolean
    workedSimilarCompanyDetails?: string
    lastJobDescription?: string
    lastSupervisorName?: string
    lastSupervisorContact?: string
    availabilityDate?: string
    bankAccountNumber?: string
    bankName?: string
    relatedToStaffMember?: boolean
    relatedToStaffMemberDetails?: string
    personalCompetencies?: string
    languageSkills?: string
    yearsExperience?: number
    skills?: string[]
  }
}

/** Postgres unique_violation (23505) — ook wanneer de driver de fout als `cause` inpakt. */
function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } } | null
  return e?.code === '23505' || e?.cause?.code === '23505'
}

/** ID-kaartnummer vergelijkbaar maken: geen spaties, punten of streepjes, hoofdletterongevoelig. */
function normalizeIdNumber(value: string | undefined): string {
  return (value ?? '').replace(/[\s.-]/g, '').toLowerCase()
}

/**
 * Zoekt een bestaande kandidaat voor dezelfde persoon. Een match vraagt achternaam én (ID-kaartnummer of
 * e-mailadres) — zo koppelt een toevallig gelijk e-mailadres geen vreemde aan een dossier, en kan niemand
 * met alleen een gok op één gegeven nagaan of iemand al bekend is.
 */
async function findExistingCandidateId(c: NewApplicationInput['candidate']): Promise<string | null> {
  const lastName = c.lastName.trim().toLowerCase()
  const idNumber = normalizeIdNumber(c.idNumber)
  const email = c.email?.trim().toLowerCase()
  const identity = []
  if (idNumber) identity.push(sql`lower(regexp_replace(${candidates.idNumber}, '[[:space:].-]', '', 'g')) = ${idNumber}`)
  if (email) identity.push(sql`lower(${candidates.email}) = ${email}`)
  if (!lastName || identity.length === 0) return null

  const [match] = await db
    .select({ id: candidates.id })
    .from(candidates)
    .where(and(sql`lower(trim(${candidates.lastName})) = ${lastName}`, sql`(${sql.join(identity, sql` or `)})`))
    .orderBy(candidates.createdAt)
    .limit(1)
  return match?.id ?? null
}

const CLOSED_STATUSES: ApplicationStatus[] = ['rejected', 'withdrawn']
// Volgorde van het wervingsproces; een stap vooruit mag alleen naar de direct volgende.
const PIPELINE_FLOW: ApplicationStatus[] = ['new', 'in_review', 'shortlisted', 'interview', 'offer', 'onboarding', 'active']

/**
 * Maakt een candidate + application aan. Publiek toegankelijk (sollicitatieformulier) en
 * gebruikt door het digitaliseer-scherm (staff, sessie vereist).
 */
export async function submitApplication(
  input: NewApplicationInput,
  requireStaff = false
): Promise<ServiceResult<{ applicationId: string; candidateId: string; uploadToken: string; reusedCandidate: boolean }>> {
  // De toegangscontrole staat bewust buiten de try: een redirect (geen toegang) mag niet als fout worden opgevangen.
  if (requireStaff) await requireAccess('applications', 'edit')
  if (!requireStaff) {
    if (input.website?.trim()) return { success: false, error: 'Aanvraag kon niet worden opgeslagen. Probeer het opnieuw.' }
    if (await isThrottledSubmission('application', input.candidate.email)) {
      return { success: false, error: 'Er zijn te veel aanvragen verstuurd. Probeer het over een uur opnieuw of neem contact met ons op.' }
    }
  }
  try {
    const customQuestions = requireStaff ? [] : await listFormQuestions('apply')
    const extraAnswers = input.extraAnswers ?? {}
    const answerError = validateAnswers(customQuestions, extraAnswers)
    if (answerError) return { success: false, error: answerError, code: INVALID_ANSWERS }

    // Dezelfde persoon solliciteert niet twee keer op dezelfde functie en krijgt geen tweede kandidaatdossier:
    // een bestaande kandidaat krijgt er alleen een nieuwe sollicitatie bij. De gegevens in het bestaande
    // dossier worden niet overschreven (een anonieme aanvrager mag andermans dossier niet wijzigen).
    const existingId = await findExistingCandidateId(input.candidate)
    if (existingId) {
      const [open] = await db
        .select({ id: applications.id })
        .from(applications)
        .where(
          and(
            eq(applications.candidateId, existingId),
            eq(applications.companyId, input.companyId),
            input.jobCategoryId
              ? eq(applications.jobCategoryId, input.jobCategoryId)
              : eq(applications.positionApplied, input.positionApplied),
            notInArray(applications.status, CLOSED_STATUSES)
          )
        )
        .limit(1)
      if (open) {
        return {
          success: false,
          code: DUPLICATE_APPLICATION,
          error: requireStaff
            ? 'Deze kandidaat heeft al een lopende sollicitatie voor deze functie bij dit bedrijf. Open het bestaande dossier in plaats van een nieuwe aan te maken.'
            : 'We hebben al een sollicitatie van jou voor deze functie ontvangen. Neem contact met ons op als je iets wilt wijzigen of aanvullen.',
        }
      }
    }

    const [candidate] = existingId
      ? [{ id: existingId }]
      : await db
      .insert(candidates)
      .values({
        // Een publieke aanvrager mag zijn eigen registratienummer niet kiezen (uniek, door HR beheerd).
        registrationNumber: requireStaff ? input.candidate.registrationNumber?.trim() || null : null,
        firstName: input.candidate.firstName,
        lastName: input.candidate.lastName,
        email: input.candidate.email ?? null,
        phone: input.candidate.phone ?? null,
        dateOfBirth: input.candidate.dateOfBirth ?? null,
        birthPlace: input.candidate.birthPlace ?? null,
        address: input.candidate.address ?? null,
        residence: input.candidate.residence ?? null,
        district: input.candidate.district ?? null,
        originVillage: input.candidate.originVillage ?? null,
        traditionalAuthority: input.candidate.traditionalAuthority ?? null,
        idNumber: input.candidate.idNumber ?? null,
        nationality: input.candidate.nationality ?? null,
        maritalStatus: input.candidate.maritalStatus ?? null,
        gender: input.candidate.gender ?? null,
        religion: input.candidate.religion ?? null,
        ethnicGroup: input.candidate.ethnicGroup ?? null,
        hasJusticeRecord: input.candidate.hasJusticeRecord ?? null,
        justiceRecordReason: input.candidate.justiceRecordReason ?? null,
        hasDriversLicense: input.candidate.hasDriversLicense ?? null,
        driversLicenseCategory: input.candidate.driversLicenseCategory ?? null,
        policeClearanceDate: input.candidate.policeClearanceDate ?? null,
        communityOfInterest: sanitizeCoi(input.candidate.communityOfInterest),
        education: input.candidate.education ?? [],
        priorTrainings: input.candidate.priorTrainings ?? [],
        workHistory: input.candidate.workHistory ?? [],
        workedSimilarCompanyBefore: input.candidate.workedSimilarCompanyBefore ?? null,
        workedSimilarCompanyDetails: input.candidate.workedSimilarCompanyDetails ?? null,
        lastJobDescription: input.candidate.lastJobDescription ?? null,
        lastSupervisorName: input.candidate.lastSupervisorName ?? null,
        lastSupervisorContact: input.candidate.lastSupervisorContact ?? null,
        availabilityDate: input.candidate.availabilityDate ?? null,
        bankAccountNumber: input.candidate.bankAccountNumber ?? null,
        bankName: input.candidate.bankName ?? null,
        relatedToStaffMember: input.candidate.relatedToStaffMember ?? null,
        relatedToStaffMemberDetails: input.candidate.relatedToStaffMemberDetails ?? null,
        personalCompetencies: input.candidate.personalCompetencies ?? null,
        languageSkills: input.candidate.languageSkills ?? null,
        yearsExperience: input.candidate.yearsExperience?.toString() ?? null,
        skills: input.candidate.skills ?? [],
      })
      .returning({ id: candidates.id })

    const [application] = await db
      .insert(applications)
      .values({
        candidateId: candidate.id,
        companyId: input.companyId,
        jobCategoryId: input.jobCategoryId || null,
        positionApplied: input.positionApplied,
        source: input.source,
        coverNote: input.coverNote ?? null,
      })
      .returning({ id: applications.id })

    await db.insert(applicationStatusHistory).values({ applicationId: application.id, fromStatus: null, toStatus: 'new' })
    await saveFormAnswers('application', application.id, customQuestions, extraAnswers)

    if (requireStaff) revalidatePath('/admin/applications')

    dispatchWebhookEvent('application.created', {
      applicationId: application.id,
      candidateId: candidate.id,
      firstName: input.candidate.firstName,
      lastName: input.candidate.lastName,
      positionApplied: input.positionApplied,
      source: input.source,
    })

    // Bevestiging alleen bij een publieke inzending; staff die een papieren formulier digitaliseert stuurt er geen.
    if (!requireStaff && input.candidate.email) {
      await enqueueMail(input.candidate.email, {
        template: 'application_received',
        name: input.candidate.firstName,
        position: input.positionApplied,
      })
    }

    return {
      success: true,
      data: {
        applicationId: application.id,
        candidateId: candidate.id,
        uploadToken: createUploadToken(application.id),
        reusedCandidate: existingId !== null,
      },
    }
  } catch (error) {
    console.error('[applications.submitApplication]', error)
    if (isUniqueViolation(error)) {
      return { success: false, error: 'Dit registratienummer is al in gebruik bij een andere kandidaat.' }
    }
    return { success: false, error: 'Aanvraag kon niet worden opgeslagen. Probeer het opnieuw.' }
  }
}

/**
 * Uploadt een document (CV, scan, ID, certificaat) naar Vercel Blob en registreert het.
 * Toegestaan voor: een ingelogde staff-sessie, of de aanroeper die het `uploadToken`
 * heeft dat `submitApplication` net voor déze applicationId teruggaf (bindt de publieke
 * upload aan de application die de aanroeper zelf zojuist aanmaakte).
 */
export async function uploadApplicationDocument(
  applicationId: string,
  file: File,
  kind: DocumentKind,
  uploadToken: string
): Promise<ServiceResult<{ path: string }>> {
  try {
    const staffSession = await checkAccess('applications', 'edit')
    const isStaff = !!staffSession

    if (!isStaff && !verifyUploadToken(applicationId, uploadToken)) {
      return { success: false, error: 'Niet geautoriseerd.' }
    }
    if (!isStaff && !APPLICANT_DOCUMENT_KINDS.includes(kind)) {
      return { success: false, error: 'Dit documenttype kan alleen door HR worden toegevoegd.' }
    }

    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      return { success: false, error: 'Bestand is te groot (max 8MB).' }
    }
    // `file.type` komt van de browser en is te vervalsen: we vertrouwen alleen de echte inhoud.
    const sniffed = await sniffFile(file)
    if (!sniffed) {
      return { success: false, error: 'Bestandstype niet toegestaan. Gebruik JPG, PNG, WEBP of PDF.' }
    }
    const safeFile = new File([file], sanitizeFileName(file.name), { type: SNIFFED_MIME[sniffed] })

    const { pathname, fileName } = await uploadDocument(applicationId, safeFile)

    await db.insert(applicationDocuments).values({
      applicationId,
      kind,
      storagePath: pathname,
      fileName,
      uploadedBy: staffSession ? staffSession.userId : null,
    })

    return { success: true, data: { path: pathname } }
  } catch (error) {
    console.error('[applications.uploadApplicationDocument]', error)
    return { success: false, error: 'Document kon niet worden geüpload.' }
  }
}

/**
 * Wijzigt de status van een application en schrijft een audit-regel weg. Alleen staff.
 */
export async function updateApplicationStatus(
  applicationId: string,
  fromStatus: ApplicationStatus,
  toStatus: ApplicationStatus,
  note?: string
): Promise<ServiceResult<null>> {
  const session = await requireAccess('applications', 'edit') // buiten de try: een redirect mag niet worden opgevangen
  try {
    // De huidige status komt uit de database, niet van de client: zo kan een verouderd scherm of een
    // handmatig verstuurde aanroep geen stappen overslaan of een gesloten sollicitatie heropenen.
    const [current] = await db.select({ status: applications.status }).from(applications).where(eq(applications.id, applicationId)).limit(1)
    if (!current) return { success: false, error: 'Sollicitatie niet gevonden.' }
    if (current.status !== fromStatus) {
      return { success: false, error: 'De status is intussen gewijzigd. Ververs de pagina en probeer opnieuw.' }
    }
    const index = PIPELINE_FLOW.indexOf(current.status)
    const isNextStep = index >= 0 && PIPELINE_FLOW[index + 1] === toStatus
    const isRejection = toStatus === 'rejected' && !CLOSED_STATUSES.includes(current.status)
    const isWithdrawal = toStatus === 'withdrawn' && !CLOSED_STATUSES.includes(current.status)
    // Een stap terug: alleen naar de direct voorgaande stap. Heropenen: een gesloten sollicitatie keert terug
    // naar de stap waarin hij was toen hij werd afgewezen/ingetrokken.
    const isPreviousStep = index > 0 && PIPELINE_FLOW[index - 1] === toStatus
    let isReopen = false
    if (CLOSED_STATUSES.includes(current.status) && PIPELINE_FLOW.includes(toStatus)) {
      const [closing] = await db
        .select({ fromStatus: applicationStatusHistory.fromStatus })
        .from(applicationStatusHistory)
        .where(and(eq(applicationStatusHistory.applicationId, applicationId), eq(applicationStatusHistory.toStatus, current.status)))
        .orderBy(desc(applicationStatusHistory.createdAt))
        .limit(1)
      isReopen = closing?.fromStatus === toStatus
    }
    if (!isNextStep && !isRejection && !isWithdrawal && !isPreviousStep && !isReopen) {
      return { success: false, error: 'Deze statuswijziging is niet toegestaan vanuit de huidige stap.' }
    }
    const reason = note?.trim().slice(0, 500) || null
    if (isRejection && !reason) {
      return { success: false, error: 'Geef een reden voor de afwijzing op.' }
    }
    if (isWithdrawal && !reason) {
      return { success: false, error: 'Geef een reden op voor het intrekken van de sollicitatie.' }
    }
    if ((isPreviousStep || isReopen) && !reason) {
      return { success: false, error: 'Geef een reden op voor het terugzetten van de sollicitatie.' }
    }

    // Alleen bijwerken als de status nog steeds de gecontroleerde is: twee gelijktijdige klikken schrijven niet allebei.
    const changed = await db
      .update(applications)
      .set({ status: toStatus, updatedAt: new Date() })
      .where(and(eq(applications.id, applicationId), eq(applications.status, current.status)))
      .returning({ id: applications.id })
    if (changed.length === 0) {
      return { success: false, error: 'De status is intussen gewijzigd. Ververs de pagina en probeer opnieuw.' }
    }

    await db.insert(applicationStatusHistory).values({
      applicationId,
      fromStatus,
      toStatus,
      changedBy: session.userId,
      note: reason,
    })

    await logAuditEvent(session, 'application_status_changed', {
      entityType: 'application',
      entityId: applicationId,
      metadata: { fromStatus, toStatus, note: reason },
    })

    dispatchWebhookEvent('application.status_changed', { applicationId, fromStatus, toStatus, note: reason })

    revalidatePath(`/admin/applications/${applicationId}`)
    revalidatePath('/admin/applications')

    return { success: true, data: null }
  } catch (error) {
    console.error('[applications.updateApplicationStatus]', error)
    return { success: false, error: 'Status kon niet worden bijgewerkt.' }
  }
}
