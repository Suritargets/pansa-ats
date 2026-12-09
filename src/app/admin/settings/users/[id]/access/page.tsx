/**
 * admin/settings/users/[id]/access/page.tsx
 * WAT:    Toegang per medewerker: wat deze persoon nu mag per onderdeel (geen/lezen/bewerken), de regels met hun
 *         periode, en een formulier om een regel toe te voegen — alleen super_admin.
 */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { ChevronLeft } from 'lucide-react'
import { db, DB_MODE } from '@/lib/db'
import { requireSession } from '@/lib/auth'
import { SUPER_ADMIN_ROLES, STAFF_ROLES } from '@/lib/roles'
import { loadAccessRules } from '@/lib/access'
import { AREAS, LEVEL_LABELS, computeAccess, roleDefault, ruleIsActive, type AccessLevel } from '@/lib/access-areas'
import { AdminShell } from '@/components/admin/AdminShell'
import { AccessRuleForm } from '@/components/admin/AccessRuleForm'
import { AccessRuleDelete } from '@/components/admin/AccessRuleDelete'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { profiles } from '../../../../../../../drizzle/schema'

const ROLE_LABELS: Record<string, string> = { super_admin: 'Super admin', hr_staff: 'HR-medewerker', recruiter: 'Recruiter', marketing: 'Marketing' }

const LEVEL_STYLE: Record<AccessLevel, string> = {
  none: 'bg-muted text-muted-foreground',
  read: 'bg-amber-100 text-amber-900',
  edit: 'bg-[var(--color-brand-deep)] text-white',
}

const fmt = (d: Date | null) =>
  d ? new Intl.DateTimeFormat('nl-NL', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Paramaribo' }).format(d) : null

export default async function UserAccessPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession([...SUPER_ADMIN_ROLES])
  const { id } = await params
  if (DB_MODE === 'demo') notFound()
  const [profile] = await db.select().from(profiles).where(eq(profiles.id, id))
  if (!profile || !(STAFF_ROLES as readonly string[]).includes(profile.role)) notFound()

  const rules = (await loadAccessRules(id)).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
  const now = new Date()
  const effective = computeAccess(profile.role, rules, now)
  const locked = profile.role === 'super_admin'

  return (
    <AdminShell session={session}>
      <Link href="/admin/settings/users" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" />
        Gebruikers &amp; rollen
      </Link>
      <h1 className="text-lg font-semibold text-foreground">
        Toegang van {profile.fullName} <span className="font-normal text-muted-foreground">({ROLE_LABELS[profile.role] ?? profile.role})</span>
      </h1>
      <p className="mt-1 mb-6 max-w-3xl text-sm text-muted-foreground">
        Per onderdeel bepaal je of deze medewerker niets, alleen mag lezen of mag bewerken — voor altijd of alleen in een periode. Zonder regel geldt het standaard van de rol.
        Een regel die nu geldt wint van het standaard; bij meerdere regels wint &ldquo;geen toegang&rdquo;, anders het hoogste niveau.
      </p>
      {locked && <p className="mb-6 rounded-lg bg-muted p-3 text-sm">Een super admin heeft altijd volledige toegang en is niet te beperken.</p>}

      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-2 text-base font-semibold text-foreground">Geldende toegang nu</h2>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {AREAS.map((area) => {
                const level = effective[area.key]
                const byRule = rules.some((r) => r.area === area.key && ruleIsActive(r, now))
                return (
                  <li key={area.key} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <span className="flex-1 text-foreground">{area.label}</span>
                    {byRule && <span className="text-xs text-muted-foreground">door regel</span>}
                    {!byRule && !locked && <span className="text-xs text-muted-foreground">rol-standaard</span>}
                    <span className={cn('min-w-28 rounded-md px-2.5 py-1 text-center text-xs font-semibold', LEVEL_STYLE[level])}>{LEVEL_LABELS[level]}</span>
                  </li>
                )
              })}
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-base font-semibold text-foreground">Regels ({rules.length})</h2>
            {rules.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nog geen regels: het standaard van de rol geldt overal.</p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {rules.map((rule) => {
                  const active = ruleIsActive(rule, now)
                  const upcoming = rule.validFrom && rule.validFrom > now
                  const area = AREAS.find((a) => a.key === rule.area)
                  return (
                    <li key={rule.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-foreground">
                          {area?.label ?? rule.area} — {LEVEL_LABELS[rule.level as AccessLevel] ?? rule.level}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {fmt(rule.validFrom) ? `van ${fmt(rule.validFrom)}` : 'altijd'}
                          {fmt(rule.validUntil) ? ` tot ${fmt(rule.validUntil)}` : fmt(rule.validFrom) ? ' (onbeperkt)' : ''}
                          {rule.note ? ` · ${rule.note}` : ''}
                        </p>
                      </div>
                      <Badge variant={active ? 'default' : 'secondary'}>{active ? 'Geldt nu' : upcoming ? 'Gepland' : 'Verlopen'}</Badge>
                      <AccessRuleDelete profileId={id} ruleId={rule.id} />
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-base font-semibold text-foreground">Standaard van de rol</h2>
            <p className="text-sm text-muted-foreground">
              {AREAS.filter((a) => roleDefault(profile.role, a.key) !== 'none').map((a) => `${a.label} (${LEVEL_LABELS[roleDefault(profile.role, a.key)].toLowerCase()})`).join(', ') || 'Geen onderdelen.'}
            </p>
          </section>
        </div>

        {!locked && <AccessRuleForm profileId={id} />}
      </div>
    </AdminShell>
  )
}
