'use server'

/**
 * contracts.ts
 * WAT:    Server Actions voor arbeidsovereenkomst-stadia (proeftijd 2mnd -> 4mnd -> 6mnd
 *         verlenging -> 12mnd verlenging -> vast), inclusief de proeftijd-evaluaties
 *         op week 4 en week 8.
 */

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { logAuditEvent } from '@/lib/audit'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { employmentContracts, contractStageEnum, contractStatusEnum, type ContractStage, type ContractStatus } from '../../drizzle/schema'
import type { ServiceResult } from '@/lib/service-result'

export interface ContractInput {
  stage: ContractStage
  status: ContractStatus
  startDate?: string
  endDate?: string
  hourlyWage?: number
  badgeNumber?: string
  badgeExpiryDate?: string
  department?: string
  jobLevel?: string
  projectLocation?: string
  bankAccount?: string
  bankName?: string
}

export async function addContract(applicationId: string, input: ContractInput): Promise<void> {
  const session = await requireAccess('contracts', 'edit')

  await db.insert(employmentContracts).values({
    applicationId,
    stage: input.stage,
    status: input.status,
    startDate: input.startDate || null,
    endDate: input.endDate || null,
    hourlyWage: input.hourlyWage?.toString() ?? null,
    badgeNumber: input.badgeNumber || null,
    badgeExpiryDate: input.badgeExpiryDate || null,
    department: input.department?.trim() || null,
    jobLevel: input.jobLevel?.trim() || null,
    projectLocation: input.projectLocation?.trim() || null,
    bankAccount: input.bankAccount || null,
    bankName: input.bankName || null,
    createdBy: session.userId,
  })

  revalidatePath(`/admin/applications/${applicationId}`)
  revalidatePath('/admin/contracts')
}

export async function setContractStatus(
  contractId: string,
  applicationId: string,
  status: ContractStatus
): Promise<void> {
  const session = await requireAccess('contracts', 'edit')

  const [current] = await db
    .select({ status: employmentContracts.status })
    .from(employmentContracts)
    .where(and(eq(employmentContracts.id, contractId), eq(employmentContracts.applicationId, applicationId)))
    .limit(1)
  if (!current) return

  await db
    .update(employmentContracts)
    .set({ status })
    .where(and(eq(employmentContracts.id, contractId), eq(employmentContracts.applicationId, applicationId)))
  await logAuditEvent(session, 'contract_status_changed', {
    entityType: 'contract',
    entityId: contractId,
    metadata: { applicationId, from: current.status, to: status },
  })

  revalidatePath(`/admin/applications/${applicationId}`)
  revalidatePath('/admin/contracts')
}

export async function updateProbationNotes(
  contractId: string,
  applicationId: string,
  week: 4 | 8,
  notes: string
): Promise<void> {
  await requireAccess('contracts', 'edit')

  await db
    .update(employmentContracts)
    .set(week === 4 ? { probationWeek4Notes: notes } : { probationWeek8Notes: notes })
    .where(and(eq(employmentContracts.id, contractId), eq(employmentContracts.applicationId, applicationId)))

  revalidatePath(`/admin/applications/${applicationId}`)
}

const text = (fd: FormData, key: string, max = 200) => String(fd.get(key) ?? '').trim().slice(0, max) || null
const isoDate = (fd: FormData, key: string): string | null | 'invalid' => {
  const v = String(fd.get(key) ?? '').trim()
  if (!v) return null
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : 'invalid'
}

/** Snel wijzigen vanuit het overzicht: status, einddatum en badge. Geen redirect. */
export async function quickUpdateContract(contractId: string, applicationId: string, fd: FormData): Promise<ServiceResult<null>> {
  const session = await requireAccess('contracts', 'edit')
  const status = String(fd.get('status') ?? '') as ContractStatus
  if (!contractStatusEnum.enumValues.includes(status)) return { success: false, error: 'Kies een geldige status.' }
  const endDate = isoDate(fd, 'endDate')
  const badgeExpiryDate = isoDate(fd, 'badgeExpiryDate')
  if (endDate === 'invalid' || badgeExpiryDate === 'invalid') return { success: false, error: 'Een datum is ongeldig.' }
  try {
    const [current] = await db
      .select({ status: employmentContracts.status })
      .from(employmentContracts)
      .where(and(eq(employmentContracts.id, contractId), eq(employmentContracts.applicationId, applicationId)))
      .limit(1)
    if (!current) return { success: false, error: 'Contract niet gevonden bij deze sollicitatie.' }

    await db
      .update(employmentContracts)
      .set({ status, endDate, badgeExpiryDate, badgeNumber: text(fd, 'badgeNumber', 50) })
      .where(and(eq(employmentContracts.id, contractId), eq(employmentContracts.applicationId, applicationId)))
    await logAuditEvent(session, 'contract_quick_updated', {
      entityType: 'contract',
      entityId: contractId,
      metadata: { applicationId, from: current.status, to: status },
    })
    revalidatePath('/admin/contracts')
    revalidatePath(`/admin/applications/${applicationId}`)
    return { success: true, data: null }
  } catch (error) {
    console.error('[contracts.quick]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}

/** Alle velden van een contractstadium wijzigen (bankgegevens en proeftijdnotities blijven ongemoeid). */
export async function updateContract(contractId: string, applicationId: string, fd: FormData): Promise<ServiceResult<null>> {
  const session = await requireAccess('contracts', 'edit')
  const stage = String(fd.get('stage') ?? '') as ContractStage
  const status = String(fd.get('status') ?? '') as ContractStatus
  if (!contractStageEnum.enumValues.includes(stage)) return { success: false, error: 'Kies een geldig stadium.' }
  if (!contractStatusEnum.enumValues.includes(status)) return { success: false, error: 'Kies een geldige status.' }
  const startDate = isoDate(fd, 'startDate')
  const endDate = isoDate(fd, 'endDate')
  const badgeExpiryDate = isoDate(fd, 'badgeExpiryDate')
  if (startDate === 'invalid' || endDate === 'invalid' || badgeExpiryDate === 'invalid') return { success: false, error: 'Een datum is ongeldig.' }
  if (startDate && endDate && endDate < startDate) return { success: false, error: 'De einddatum ligt vóór de startdatum.' }
  const wageRaw = String(fd.get('hourlyWage') ?? '').trim().replace(',', '.')
  if (wageRaw && !/^\d+(\.\d{1,2})?$/.test(wageRaw)) return { success: false, error: 'Uurloon is ongeldig (bijvoorbeeld 12.50).' }
  try {
    const [current] = await db
      .select({ id: employmentContracts.id })
      .from(employmentContracts)
      .where(and(eq(employmentContracts.id, contractId), eq(employmentContracts.applicationId, applicationId)))
      .limit(1)
    if (!current) return { success: false, error: 'Contract niet gevonden bij deze sollicitatie.' }

    await db
      .update(employmentContracts)
      .set({
        stage,
        status,
        startDate,
        endDate,
        badgeExpiryDate,
        hourlyWage: wageRaw || null,
        badgeNumber: text(fd, 'badgeNumber', 50),
        department: text(fd, 'department'),
        jobLevel: text(fd, 'jobLevel'),
        projectLocation: text(fd, 'projectLocation'),
      })
      .where(and(eq(employmentContracts.id, contractId), eq(employmentContracts.applicationId, applicationId)))
    await logAuditEvent(session, 'contract_updated', {
      entityType: 'contract',
      entityId: contractId,
      metadata: { applicationId, stage, status },
    })
    revalidatePath('/admin/contracts')
    revalidatePath(`/admin/applications/${applicationId}`)
    return { success: true, data: null }
  } catch (error) {
    console.error('[contracts.update]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}
