/**
 * client/candidates/page.tsx
 * WAT:    Kandidaten-overzicht voor de client (mobiel ontwerp 08): filterchips (Alle / Shortlist /
 *         Gesprek / Geplaatst), lijst van gedeelde profielen met avatar, functie en status.
 */

import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { requireSession } from '@/lib/auth'
import { listSharedApplicationsForClient } from '@/services/queries'
import { PortalShell, ChipBar, WhiteCard } from '@/components/portal/PortalShell'
import { Avatar } from '@/components/admin/Avatar'
import { StatusBadge } from '@/components/admin/StatusBadge'
import { getClientLang } from '@/lib/portal-lang'
import { formatPortalDate, portalT } from '@/lib/portal-i18n'
import type { ApplicationStatus } from '@/types/database'

const FILTERS: Record<string, { label: 'filterShortlist' | 'filterInterview' | 'filterPlaced'; statuses: ApplicationStatus[] }> = {
  shortlist: { label: 'filterShortlist', statuses: ['shortlisted'] },
  gesprek: { label: 'filterInterview', statuses: ['interview', 'offer'] },
  geplaatst: { label: 'filterPlaced', statuses: ['onboarding', 'active'] },
}

export default async function ClientCandidatesPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const session = await requireSession(['client'], '/client')
  if (!session.clientId) redirect('/client')

  const { filter } = await searchParams
  const { lang } = await getClientLang(session.clientId)
  const t = portalT(lang)
  const all = await listSharedApplicationsForClient(session.clientId)
  const active = filter ? FILTERS[filter] : undefined
  const shown = active ? all.filter((a) => active.statuses.includes(a.status)) : all

  return (
    <PortalShell variant="client" session={session} wide title={t.candidates} back="/client/dashboard">
      <ChipBar
        chips={[
          { label: t.all(all.length), href: '/client/candidates', active: !active },
          ...Object.entries(FILTERS).map(([key, f]) => ({
            label: t[f.label],
            href: `/client/candidates?filter=${key}`,
            active: filter === key,
          })),
        ]}
      />

      {shown.length === 0 ? (
        <WhiteCard className="mt-4 text-sm text-[#5b6558]">
          {all.length === 0 ? t.noneShared : t.noneInGroup}
        </WhiteCard>
      ) : (
        <ul className="mt-4 space-y-2.5 md:grid md:grid-cols-2 md:gap-3 md:space-y-0">
          {shown.map((app) => (
            <li key={app.id}>
              <Link href={`/client/applications/${app.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-[#10150f] shadow-sm">
                <Avatar name={`${app.candidate.firstName} ${app.candidate.lastName}`} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">
                    {app.candidate.firstName} {app.candidate.lastName}
                  </span>
                  <span className="block truncate text-sm text-[#5b6558]">{app.positionApplied}</span>
                  <span className="block text-xs text-[#8a9486]">{t.sharedOnCap(formatPortalDate(app.share.sharedAt, lang))}</span>
                </span>
                <StatusBadge status={app.status} lang={lang} />
                <ChevronRight className="size-4 shrink-0 text-[#8a9486]" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PortalShell>
  )
}
