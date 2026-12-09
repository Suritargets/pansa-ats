'use server'

/**
 * candidate-accounts.ts
 * WAT:    Server Action waarmee HR een kandidaat uitnodigt voor het kandidaatportaal (/candidate).
 * WAAROM: Een kandidaat-account ontstaat nooit vanzelf bij solliciteren (spam/nepmails) en HR kiest nooit
 *         een wachtwoord: het account krijgt een onbruikbaar wachtwoord plus een eenmalige uitnodigingslink
 *         (zelfde mechaniek als bij gebruikersbeheer). De link gaat per mail naar het adres van de kandidaat
 *         en wordt één keer aan HR getoond voor als de mail niet verstuurd kan worden.
 *         Dezelfde actie stuurt een nieuwe link als het account al bestaat (bv. wachtwoord kwijt).
 */

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { hashPassword, requireSession } from '@/lib/auth'
import { buildSetPasswordLink, issueAuthToken } from '@/lib/auth-links'
import { sendAuthLinkMail } from '@/lib/auth-mail'
import { generateToken } from '@/lib/auth-tokens'
import { logAuditEvent } from '@/lib/audit'
import { requireAccess } from '@/lib/access'
import { candidates, profiles } from '../../drizzle/schema'

export type CandidateInviteResult = { error: string | null; link?: string; email?: string; created?: boolean }

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Alleen super_admin en hr_staff: een recruiter beoordeelt, maar beheert geen logins. */
const INVITE_ROLES = ['super_admin', 'hr_staff'] as const

export async function inviteCandidateAccount(candidateId: string, applicationId?: string): Promise<CandidateInviteResult> {
  const session = await requireSession([...INVITE_ROLES])
  await requireAccess('candidates', 'edit')

  try {
    const [candidate] = await db
      .select({ id: candidates.id, firstName: candidates.firstName, lastName: candidates.lastName, email: candidates.email })
      .from(candidates)
      .where(eq(candidates.id, candidateId))
    if (!candidate) return { error: 'Kandidaat niet gevonden.' }

    const [own] = await db
      .select({ id: profiles.id, email: profiles.email, fullName: profiles.fullName, active: profiles.active, role: profiles.role })
      .from(profiles)
      .where(eq(profiles.candidateId, candidateId))

    let target: { id: string; email: string; fullName: string }
    let created = false

    if (own) {
      if (own.role !== 'candidate') return { error: 'Dit dossier is gekoppeld aan een ander soort account.' }
      if (!own.active) return { error: 'Dit kandidaat-account is gedeactiveerd. Activeer het eerst bij Instellingen, Gebruikers.' }
      target = own
    } else {
      const email = (candidate.email ?? '').trim().toLowerCase()
      if (!EMAIL_PATTERN.test(email)) return { error: 'Deze kandidaat heeft geen geldig e-mailadres. Vul dat eerst aan.' }

      const [taken] = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.email, email))
      if (taken) return { error: 'Dit e-mailadres is al in gebruik door een ander account.' }

      const fullName = `${candidate.firstName} ${candidate.lastName}`.trim()
      const [row] = await db
        .insert(profiles)
        .values({
          email,
          fullName,
          role: 'candidate',
          candidateId,
          // Onbruikbaar wachtwoord: niemand kent het; de kandidaat stelt het zelf in via de uitnodiging.
          passwordHash: await hashPassword(generateToken()),
        })
        .returning({ id: profiles.id })
      target = { id: row.id, email, fullName }
      created = true
    }

    const token = await issueAuthToken(target.id, 'invite', session.userId)
    await sendAuthLinkMail({ email: target.email, fullName: target.fullName }, token, 'invite', session.userId)
    if (created) {
      await logAuditEvent(session, 'candidate_account_created', { entityType: 'candidate', entityId: candidateId, metadata: { profileId: target.id } })
    }
    await logAuditEvent(session, 'invite_issued', { entityType: 'profile', entityId: target.id })

    if (applicationId) revalidatePath(`/admin/applications/${applicationId}`)
    revalidatePath('/admin/settings/users')
    return { error: null, link: await buildSetPasswordLink(token), email: target.email, created }
  } catch (error) {
    console.error('[candidate-accounts.inviteCandidateAccount]', error)
    return { error: 'Uitnodigen is niet gelukt. Probeer het opnieuw.' }
  }
}
