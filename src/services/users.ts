'use server'

/**
 * users.ts
 * WAT:    Server Actions voor gebruikersbeheer (staff/client-accounts) — alleen super_admin.
 * WAAROM: Een beheerder kiest nooit meer een wachtwoord voor iemand anders: een nieuw account krijgt
 *         een onbruikbaar wachtwoord plus een eenmalige uitnodigingslink waarmee de gebruiker zelf
 *         een wachtwoord instelt. De link gaat per mail naar de gebruiker en wordt ook één keer aan de
 *         beheerder getoond, als de mail niet verstuurd kan worden.
 *         Deactiveren en rolwijzigingen verhogen `session_version`, zodat lopende sessies direct stoppen.
 */

import { revalidatePath } from 'next/cache'
import { eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { hashPassword, requireSession } from '@/lib/auth'
import { buildSetPasswordLink, issueAuthToken } from '@/lib/auth-links'
import { sendAuthLinkMail } from '@/lib/auth-mail'
import { generateToken } from '@/lib/auth-tokens'
import { logAuditEvent } from '@/lib/audit'
import { SUPER_ADMIN_ROLES } from '@/lib/roles'
import { profiles, userRoleEnum, type UserRole } from '../../drizzle/schema'
import type { ServiceResult } from '@/lib/service-result'

export type CreateUserState = { error: string | null; link?: string; email?: string }

// Kandidaat-accounts worden niet door een beheerder aangemaakt: die koppelen aan een kandidaat-record.
const CREATABLE_ROLES = userRoleEnum.enumValues.filter((role) => role !== 'candidate')

function isCreatableRole(value: string): value is UserRole {
  return (CREATABLE_ROLES as string[]).includes(value)
}

export async function createUser(_prev: CreateUserState, formData: FormData): Promise<CreateUserState> {
  const session = await requireSession([...SUPER_ADMIN_ROLES])

  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const fullName = String(formData.get('fullName') ?? '').trim()
  const role = String(formData.get('role') ?? 'hr_staff')
  const clientId = String(formData.get('clientId') ?? '').trim() || null

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Vul een geldig e-mailadres in.' }
  if (!fullName) return { error: 'Vul een naam in.' }
  if (!isCreatableRole(role)) return { error: 'Kies een geldige rol.' }
  if (role === 'client' && !clientId) return { error: 'Kies de client waaraan dit account hoort.' }

  const [existing] = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.email, email))
  if (existing) return { error: 'Dit e-mailadres is al in gebruik.' }

  const [created] = await db
    .insert(profiles)
    .values({
      email,
      fullName,
      role,
      clientId: role === 'client' ? clientId : null,
      // Onbruikbaar wachtwoord: niemand kent het; de gebruiker stelt het zelf in via de uitnodiging.
      passwordHash: await hashPassword(generateToken()),
    })
    .returning({ id: profiles.id })

  const token = await issueAuthToken(created.id, 'invite', session.userId)
  await sendAuthLinkMail({ email, fullName }, token, 'invite', session.userId)
  await logAuditEvent(session, 'user_created', { entityType: 'profile', entityId: created.id, metadata: { email, role } })
  await logAuditEvent(session, 'invite_issued', { entityType: 'profile', entityId: created.id })
  revalidatePath('/admin/settings/users')
  return { error: null, link: await buildSetPasswordLink(token), email }
}

/** Nieuwe eenmalige link (72 uur geldig) voor een bestaand account, bv. bij een vergeten wachtwoord. */
export async function createAccessLink(id: string): Promise<{ error: string | null; link?: string }> {
  const session = await requireSession([...SUPER_ADMIN_ROLES])
  const [profile] = await db
    .select({ id: profiles.id, active: profiles.active, email: profiles.email, fullName: profiles.fullName })
    .from(profiles)
    .where(eq(profiles.id, id))
  if (!profile) return { error: 'Account niet gevonden.' }
  if (!profile.active) return { error: 'Dit account is gedeactiveerd.' }

  const token = await issueAuthToken(id, 'invite', session.userId)
  await sendAuthLinkMail(profile, token, 'invite', session.userId)
  await logAuditEvent(session, 'invite_issued', { entityType: 'profile', entityId: id })
  return { error: null, link: await buildSetPasswordLink(token) }
}

export async function toggleUserActive(id: string, active: boolean): Promise<void> {
  const session = await requireSession([...SUPER_ADMIN_ROLES])
  if (session.userId === id) return // eigen account niet deactiveren
  await db
    .update(profiles)
    .set({ active, sessionVersion: sql`${profiles.sessionVersion} + 1` })
    .where(eq(profiles.id, id))
  await logAuditEvent(session, active ? 'user_activated' : 'user_deactivated', { entityType: 'profile', entityId: id })
  revalidatePath('/admin/settings/users')
}

export async function updateUserRole(id: string, role: UserRole): Promise<void> {
  const session = await requireSession([...SUPER_ADMIN_ROLES])
  if (session.userId === id) return // eigen rol niet wijzigen
  if (!isCreatableRole(role)) return // geen kandidaat-rol toekennen en geen onbekende waarden
  await db
    .update(profiles)
    .set({ role, sessionVersion: sql`${profiles.sessionVersion} + 1` })
    .where(eq(profiles.id, id))
  await logAuditEvent(session, 'user_role_changed', { entityType: 'profile', entityId: id, metadata: { role } })
  revalidatePath('/admin/settings/users')
}

/** Gedeeld door snel en volledig bewerken. Eigen account: geen rol- of statuswijziging. Client- en kandidaat-accounts houden hun rol. */
async function applyUserEdit(id: string, fd: FormData, withEmail: boolean): Promise<ServiceResult<null>> {
  const session = await requireSession([...SUPER_ADMIN_ROLES])
  const fullName = String(fd.get('fullName') ?? '').trim().slice(0, 200)
  if (!fullName) return { success: false, error: 'Vul een naam in.' }
  try {
    const [current] = await db.select({ role: profiles.role, active: profiles.active, email: profiles.email }).from(profiles).where(eq(profiles.id, id))
    if (!current) return { success: false, error: 'Account niet gevonden.' }
    const isSelf = session.userId === id
    const values: Partial<typeof profiles.$inferInsert> = { fullName }

    if (withEmail) {
      const email = String(fd.get('email') ?? '').trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { success: false, error: 'Vul een geldig e-mailadres in.' }
      if (email !== current.email) {
        const [taken] = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.email, email))
        if (taken) return { success: false, error: 'Dit e-mailadres is al in gebruik.' }
        values.email = email
      }
    }

    let revoke = false
    const fixedRole = current.role === 'client' || current.role === 'candidate'
    if (!isSelf && !fixedRole) {
      const role = String(fd.get('role') ?? current.role)
      if (!isCreatableRole(role) || role === 'client') return { success: false, error: 'Kies een geldige rol.' }
      if (role !== current.role) {
        values.role = role
        revoke = true
      }
    }
    if (!isSelf) {
      const active = fd.get('active') === 'on'
      if (active !== current.active) {
        values.active = active
        revoke = true
      }
    }
    if (revoke) values.sessionVersion = sql`${profiles.sessionVersion} + 1` as unknown as number

    await db.update(profiles).set(values).where(eq(profiles.id, id))
    await logAuditEvent(session, 'user_updated', { entityType: 'profile', entityId: id, metadata: { role: values.role, active: values.active } })
    revalidatePath('/admin/settings/users')
    revalidatePath(`/admin/settings/users/${id}`)
    return { success: true, data: null }
  } catch (error) {
    console.error('[users.edit]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}

export async function quickUpdateUser(id: string, fd: FormData): Promise<ServiceResult<null>> {
  return applyUserEdit(id, fd, false)
}

export async function updateUser(id: string, fd: FormData): Promise<ServiceResult<null>> {
  return applyUserEdit(id, fd, true)
}
