'use server'

/**
 * contracts.ts
 * WAT:    Server Actions voor arbeidsovereenkomst-stadia (proeftijd 2mnd -> 4mnd -> 6mnd
 *         verlenging -> 12mnd verlenging -> vast), inclusief de proeftijd-evaluaties
 *         op week 4 en week 8.
 */

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { logAuditEvent } from '@/lib/audit'
import { employmentContracts, type ContractStage, type ContractStatus } from '../../drizzle/schema'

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

  await db
    .update(employmentContracts)
    .set({ status })
    .where(and(eq(employmentContracts.id, contractId), eq(employmentContracts.applicationId, applicationId)))

  await logAuditEvent(session, 'contract_status_updated', {
    entityType: 'application',
    entityId: applicationId,
    metadata: { contractId, status },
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
  const session = await requireAccess('contracts', 'edit')

  await db
    .update(employmentContracts)
    .set(week === 4 ? { probationWeek4Notes: notes } : { probationWeek8Notes: notes })
    .where(and(eq(employmentContracts.id, contractId), eq(employmentContracts.applicationId, applicationId)))

  await logAuditEvent(session, 'contract_probation_notes_updated', {
    entityType: 'application',
    entityId: applicationId,
    metadata: { contractId, week },
  })

  revalidatePath(`/admin/applications/${applicationId}`)
}
