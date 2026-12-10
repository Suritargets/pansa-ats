/**
 * submit-throttle.ts
 * WAT:    Beperkt misbruik van de publieke formulieren (sollicitatie en personeelsaanvraag): per IP en per
 *         e-mailadres maximaal een aantal inzendingen per uur. De tellingen komen uit het audit-log, dus er is
 *         geen aparte tabel of migratie nodig.
 * WAAROM: Zonder beperking kan iemand via /apply bevestigingsmails naar willekeurige adressen laten sturen en de
 *         kandidaten-, client- en mailwachtrij vervuilen. Bij een databasefout laten we de inzending door
 *         (een kandidaat mag nooit buitengesloten worden door een defect in de beveiliging).
 */

import { headers } from 'next/headers'
import { and, count, gte, sql } from 'drizzle-orm'
import { db, DB_MODE } from './db'
import { logAuditEvent } from './audit'
import { clientIpFromForwardedFor } from './login-throttle'
import { auditLog } from '../../drizzle/schema'

const WINDOW_MS = 60 * 60 * 1000
export const MAX_SUBMISSIONS_PER_IP = 30
export const MAX_SUBMISSIONS_PER_EMAIL = 5
const ACTION = 'public_submission'

export type SubmissionKind = 'application' | 'vacancy_request'

/** Controleert de limieten en legt, als het mag, de inzending vast. Geeft `true` als de inzending geweigerd moet worden. */
export async function isThrottledSubmission(kind: SubmissionKind, email: string | null | undefined): Promise<boolean> {
  if (DB_MODE === 'demo') return false
  try {
    const ip = clientIpFromForwardedFor((await headers()).get('x-forwarded-for'))
    const normalizedEmail = email?.trim().toLowerCase().slice(0, 200) || null
    const since = new Date(Date.now() - WINDOW_MS)

    const recent = (field: 'ip' | 'email', value: string) =>
      db
        .select({ n: count() })
        .from(auditLog)
        .where(and(sql`${auditLog.action} = ${ACTION}`, gte(auditLog.createdAt, since), sql`${auditLog.metadata}->>${field} = ${value}`))

    if (ip) {
      const [{ n }] = await recent('ip', ip)
      if (n >= MAX_SUBMISSIONS_PER_IP) return true
    }
    if (normalizedEmail) {
      const [{ n }] = await recent('email', normalizedEmail)
      if (n >= MAX_SUBMISSIONS_PER_EMAIL) return true
    }

    await logAuditEvent({ userId: null, email: normalizedEmail ?? 'onbekend' }, ACTION, {
      metadata: { kind, ip, email: normalizedEmail },
    })
    return false
  } catch (error) {
    console.error('[submit-throttle]', error)
    return false
  }
}
