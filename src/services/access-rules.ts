'use server'

/**
 * access-rules.ts
 * WAT:    Server Actions om toegangsregels per medewerker toe te voegen en in te trekken — alleen super_admin.
 * WAAROM: Een regel geeft een onderdeel een niveau (geen/lezen/bewerken), optioneel alleen in een periode.
 *         Tijden worden ingevuld in Surinaamse tijd (UTC-3) en als tijdstip opgeslagen. Elke wijziging komt in de audit-log
 *         en trekt lopende sessies niet in: de regels worden bij elke request opnieuw gelezen.
 */

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireSession } from '@/lib/auth'
import { SUPER_ADMIN_ROLES, STAFF_ROLES } from '@/lib/roles'
import { logAuditEvent } from '@/lib/audit'
import { ACCESS_LEVELS, isAreaKey } from '@/lib/access-areas'
import { profiles, staffAccessRules } from '../../drizzle/schema'

export type AccessRuleState = { error: string | null; ok?: boolean }

/** `datetime-local` ("2026-12-09T14:30") in Surinaamse tijd (UTC-3) → Date; leeg → null; ongeldig → undefined. */
function parseLocal(value: FormDataEntryValue | null): Date | null | undefined {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw) return null
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw)) return undefined
  const date = new Date(`${raw}:00-03:00`)
  return Number.isNaN(date.getTime()) ? undefined : date
}

export async function addAccessRule(profileId: string, _prev: AccessRuleState, formData: FormData): Promise<AccessRuleState> {
  const session = await requireSession([...SUPER_ADMIN_ROLES])
  const area = String(formData.get('area') ?? '')
  const level = String(formData.get('level') ?? '')
  const validFrom = parseLocal(formData.get('validFrom'))
  const validUntil = parseLocal(formData.get('validUntil'))
  const note = String(formData.get('note') ?? '').trim().slice(0, 300) || null

  if (!isAreaKey(area)) return { error: 'Kies een onderdeel.' }
  if (!(ACCESS_LEVELS as readonly string[]).includes(level)) return { error: 'Kies een niveau.' }
  if (validFrom === undefined || validUntil === undefined) return { error: 'Vul datum en tijd volledig in.' }
  if (validFrom && validUntil && validUntil <= validFrom) return { error: 'De einddatum moet na de startdatum liggen.' }

  const [profile] = await db.select({ id: profiles.id, role: profiles.role }).from(profiles).where(eq(profiles.id, profileId))
  if (!profile) return { error: 'Medewerker niet gevonden.' }
  if (!(STAFF_ROLES as readonly string[]).includes(profile.role)) return { error: 'Toegangsregels gelden alleen voor medewerkers.' }
  if (profile.role === 'super_admin') return { error: 'Een super admin heeft altijd volledige toegang en is niet te beperken.' }

  try {
    const [created] = await db
      .insert(staffAccessRules)
      .values({ profileId, area, level, validFrom, validUntil, note, createdBy: session.userId })
      .returning({ id: staffAccessRules.id })
    await logAuditEvent(session, 'access_rule_added', {
      entityType: 'profile',
      entityId: profileId,
      metadata: { ruleId: created.id, area, level, validFrom: validFrom?.toISOString() ?? null, validUntil: validUntil?.toISOString() ?? null },
    })
  } catch {
    return { error: 'Opslaan mislukt. Is de database-migratie 0021 uitgevoerd?' }
  }
  revalidatePath(`/admin/settings/users/${profileId}/access`)
  return { error: null, ok: true }
}

export async function deleteAccessRule(profileId: string, ruleId: string): Promise<void> {
  const session = await requireSession([...SUPER_ADMIN_ROLES])
  await db.delete(staffAccessRules).where(and(eq(staffAccessRules.id, ruleId), eq(staffAccessRules.profileId, profileId)))
  await logAuditEvent(session, 'access_rule_removed', { entityType: 'profile', entityId: profileId, metadata: { ruleId } })
  revalidatePath(`/admin/settings/users/${profileId}/access`)
}
