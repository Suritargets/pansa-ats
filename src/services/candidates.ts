'use server'

/**
 * candidates.ts
 * WAT:    Server Actions voor kandidaatgegevens die niet bij de sollicitatie zelf horen —
 *         noodcontacten (van "Basisgegevens nieuwe medewerker") en het bewerken van de
 *         kandidaat zelf vanuit de kandidatenlijst (detail-paneel).
 */

import { revalidatePath } from 'next/cache'
import { and, desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { logAuditEvent } from '@/lib/audit'
import { coiFromFormData } from '@/constants/coi'
import {
  applications,
  companies,
  emergencyContacts,
  candidates,
  type ApplicationStatus,
  type Candidate,
  type Gender,
  type MaritalStatus,
} from '../../drizzle/schema'

export interface EmergencyContactInput {
  name: string
  relationship?: string
  phone?: string
  address?: string
  priority?: number
}

export async function addEmergencyContact(
  candidateId: string,
  applicationId: string,
  input: EmergencyContactInput
): Promise<void> {
  await requireAccess('candidates', 'edit')

  await db.insert(emergencyContacts).values({
    candidateId,
    name: input.name,
    relationship: input.relationship || null,
    phone: input.phone || null,
    address: input.address || null,
    priority: input.priority ?? 1,
  })

  revalidatePath(`/admin/applications/${applicationId}`)
}

export async function removeEmergencyContact(id: string, applicationId: string): Promise<void> {
  const session = await requireAccess('candidates', 'edit')
  const [application] = await db.select({ candidateId: applications.candidateId }).from(applications).where(eq(applications.id, applicationId)).limit(1)
  if (!application) return
  const deleted = await db
    .delete(emergencyContacts)
    .where(and(eq(emergencyContacts.id, id), eq(emergencyContacts.candidateId, application.candidateId)))
    .returning({ id: emergencyContacts.id })
  // Alleen loggen als er echt een noodcontact van deze kandidaat is verwijderd.
  if (deleted.length > 0) await logAuditEvent(session, 'emergency_contact_removed', { entityType: 'candidate', entityId: application.candidateId })
  revalidatePath(`/admin/applications/${applicationId}`)
}

export interface UpdateCandidateState {
  success: boolean
  error?: string
  candidate?: Candidate
}

function splitList(value: FormDataEntryValue | null): string[] {
  return String(value ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
}

export async function updateCandidate(
  id: string,
  _prevState: UpdateCandidateState,
  formData: FormData
): Promise<UpdateCandidateState> {
  const session = await requireAccess('candidates', 'edit')

  const firstName = String(formData.get('firstName') ?? '').trim()
  const lastName = String(formData.get('lastName') ?? '').trim()
  if (!firstName || !lastName) {
    return { success: false, error: 'Voornaam en achternaam zijn verplicht.' }
  }

  const relatedToStaffMember = formData.get('relatedToStaffMember') === 'on'

  const values = {
    // Het nummer van het papieren registratieformulier; leeg = terugvallen op het automatische REG-#####.
    registrationNumber: String(formData.get('registrationNumber') ?? '').trim() || null,
    policeClearanceDate: String(formData.get('policeClearanceDate') ?? '').trim() || null,
    generalPractitioner: String(formData.get('generalPractitioner') ?? '').trim() || null,
    originVillage: String(formData.get('originVillage') ?? '').trim() || null,
    traditionalAuthority: String(formData.get('traditionalAuthority') ?? '').trim() || null,
    relatedToStaffMember,
    relatedToStaffMemberDetails: relatedToStaffMember
      ? String(formData.get('relatedToStaffMemberDetails') ?? '').trim() || null
      : null,
    communityOfInterest: coiFromFormData(formData),
    firstName,
    lastName,
    email: String(formData.get('email') ?? '').trim() || null,
    phone: String(formData.get('phone') ?? '').trim() || null,
    dateOfBirth: String(formData.get('dateOfBirth') ?? '').trim() || null,
    gender: (String(formData.get('gender') ?? '').trim() || null) as Gender | null,
    maritalStatus: (String(formData.get('maritalStatus') ?? '').trim() || null) as MaritalStatus | null,
    nationality: String(formData.get('nationality') ?? '').trim() || null,
    residence: String(formData.get('residence') ?? '').trim() || null,
    district: String(formData.get('district') ?? '').trim() || null,
    address: String(formData.get('address') ?? '').trim() || null,
    hasDriversLicense: formData.get('hasDriversLicense') === 'on',
    driversLicenseCategory: String(formData.get('driversLicenseCategory') ?? '').trim() || null,
    yearsExperience: String(formData.get('yearsExperience') ?? '').trim() || null,
    skills: splitList(formData.get('skills')),
    certifications: splitList(formData.get('certifications')),
    notes: String(formData.get('notes') ?? '').trim() || null,
  }

  let updated: Candidate | undefined
  try {
    ;[updated] = await db
      .update(candidates)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(candidates.id, id))
      .returning()
  } catch (error) {
    const e = error as { code?: string; cause?: { code?: string } }
    if (e.code === '23505' || e.cause?.code === '23505') {
      return { success: false, error: 'Dit registratienummer is al in gebruik bij een andere kandidaat.' }
    }
    console.error('[candidates.updateCandidate]', error)
    return { success: false, error: 'Kandidaat kon niet worden opgeslagen.' }
  }

  if (!updated) {
    return { success: false, error: 'Kandidaat niet gevonden.' }
  }

  await logAuditEvent(session, 'candidate_updated', { entityType: 'candidate', entityId: id })
  revalidatePath('/admin/candidates')

  return { success: true, candidate: updated }
}

export interface CandidateApplicationSummary {
  id: string
  positionApplied: string
  status: ApplicationStatus
  companyName: string
  createdAt: Date
}

// Opgehaald vanuit het CandidateDetailSheet client component (candidates-lijst) om per
// kandidaat te tonen bij welke bedrijven gesolliciteerd is + een link naar het CV per
// sollicitatie (CV-huisstijl hangt af van het bedrijf, zie CandidateCv.tsx).
export async function getApplicationsForCandidate(candidateId: string): Promise<CandidateApplicationSummary[]> {
  await requireAccess('candidates', 'edit')

  const rows = await db
    .select({ application: applications, companyName: companies.name })
    .from(applications)
    .innerJoin(companies, eq(applications.companyId, companies.id))
    .where(eq(applications.candidateId, candidateId))
    .orderBy(desc(applications.createdAt))

  return rows.map(({ application, companyName }) => ({
    id: application.id,
    positionApplied: application.positionApplied,
    status: application.status,
    companyName,
    createdAt: application.createdAt,
  }))
}
