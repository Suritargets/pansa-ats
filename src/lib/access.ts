/**
 * access.ts
 * WAT:    Server-kant van de toegangsrechten per medewerker: laadt de regels, berekent het geldende niveau per
 *         onderdeel en bewaakt pagina's, acties en API-routes (`requireAccess`).
 * WAAROM: De regels worden bij elke request gecontroleerd (met periode van/tot), dus een verlopen of ingetrokken
 *         regel werkt direct. Ontbreekt de tabel (migratie nog niet gedraaid) of de database, dan gelden de
 *         rol-standaarden uit access-areas.ts.
 */

import { cache } from 'react'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db, DB_MODE } from './db'
import { getSession, requireSession, type SessionData } from './auth'
import { STAFF_ROLES } from './roles'
import { atLeast, computeAccess, type AccessLevel, type AccessRuleLike, type AreaKey } from './access-areas'
import { staffAccessRules } from '../../drizzle/schema'

export async function loadAccessRules(profileId: string) {
  if (DB_MODE === 'demo') return []
  try {
    return await db.select().from(staffAccessRules).where(eq(staffAccessRules.profileId, profileId))
  } catch (error) {
    // Alleen een ontbrekende tabel (migratie nog niet gedraaid) valt terug op de rolstandaard. Bij een andere
    // fout niet: dan zou een "geen"-regel tijdelijk vervallen (fail-open). De fout wordt doorgegeven.
    const text = `${(error as { code?: string })?.code ?? ''} ${(error as Error)?.message ?? ''} ${(error as { cause?: Error })?.cause?.message ?? ''}`
    if (/42P01|does not exist/i.test(text)) return []
    throw error
  }
}

const accessMapFor = cache(async (userId: string, role: string): Promise<Record<AreaKey, AccessLevel>> => {
  const rules: AccessRuleLike[] = role === 'super_admin' ? [] : await loadAccessRules(userId)
  return computeAccess(role, rules)
})

export function getAccessMap(session: Pick<SessionData, 'userId' | 'role'>) {
  return accessMapFor(session.userId, session.role)
}

/**
 * Vereist een staff-sessie met minstens `level` op `area`. Zonder toegang: doorsturen naar de uitlegpagina.
 * Gebruik `lezen` voor pagina's en `bewerken` ('edit') voor server actions die iets wijzigen.
 */
export async function requireAccess(area: AreaKey, level: AccessLevel = 'read'): Promise<SessionData> {
  const session = await requireSession([...STAFF_ROLES])
  const map = await getAccessMap(session)
  if (!atLeast(map[area], level)) redirect(`/admin/geen-toegang?onderdeel=${area}&niveau=${level}`)
  return session
}

/** Zoals `requireAccess`, maar geeft `null` terug in plaats van door te sturen (voor API-routes). */
export async function checkAccess(area: AreaKey, level: AccessLevel = 'read'): Promise<SessionData | null> {
  const session = await getSession()
  if (!session || !(STAFF_ROLES as readonly string[]).includes(session.role)) return null
  const map = await getAccessMap(session)
  return atLeast(map[area], level) ? session : null
}

/** Toegang via een van meerdere onderdelen (bv. vacaturebewerken vanuit Clientzone óf Marketing). */
export async function requireAnyAccess(areas: AreaKey[], level: AccessLevel = 'read'): Promise<SessionData> {
  const session = await requireSession([...STAFF_ROLES])
  const map = await getAccessMap(session)
  if (!areas.some((area) => atLeast(map[area], level))) redirect(`/admin/geen-toegang?onderdeel=${areas[0]}&niveau=${level}`)
  return session
}
