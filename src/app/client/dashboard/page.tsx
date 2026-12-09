/**
 * client/dashboard/page.tsx
 * WAT:    Bedrijvendashboard (mobiel ontwerp 07): begroeting, vier tegels (gedeelde profielen, geplaatst,
 *         open aanvragen, in onboarding), recente gedeelde sollicitaties met status.
 * WAAROM: Een client ziet uitsluitend wat met hem gedeeld is en zijn eigen aanvragen — `session.clientId`.
 */

import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Briefcase, ChevronRight, ClipboardList, UserCheck, Users } from 'lucide-react'
import { requireSession } from '@/lib/auth'
import { getClientById, listOwnVacancyRequestsForClient, listSharedApplicationsForClient } from '@/services/queries'
import { PortalShell, SectionTitle, StatTile, WhiteCard } from '@/components/portal/PortalShell'
import { Avatar } from '@/components/admin/Avatar'
import { StatusBadge } from '@/components/admin/StatusBadge'
import { getClientLang } from '@/lib/portal-lang'
import { formatPortalDate, portalT } from '@/lib/portal-i18n'

export default async function ClientDashboardPage() {
  const session = await requireSession(['client'], '/client')
  if (!session.clientId) redirect('/client')

  const { lang } = await getClientLang(session.clientId)
  const t = portalT(lang)
  const [client, applications, requests] = await Promise.all([
    getClientById(session.clientId),
    listSharedApplicationsForClient(session.clientId),
    listOwnVacancyRequestsForClient(session.clientId),
  ])

  const placed = applications.filter((a) => a.status === 'active').length
  const onboarding = applications.filter((a) => a.status === 'onboarding').length
  const openRequests = requests.filter((r) => ['submitted', 'reviewing', 'approved'].includes(r.status)).length

  return (
    <PortalShell
      variant="client"
      session={session}
      wide
      title={t.dashTitle}
      hero={
        <header
          className="px-4 pt-4 pb-5"
          style={{ backgroundImage: 'linear-gradient(180deg,rgba(255,255,255,.72),#f4f6f2),url(/landing/hero.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}
        >
          <p className="text-sm text-[#10150f]/70">{client?.name ?? t.clientPortal}</p>
          <h1 className="font-sans text-3xl font-black">{t.dashTitle}</h1>
          <p className="mt-1 text-sm text-[#10150f]/80">{t.dashSubtitle}</p>
        </header>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={ClipboardList} value={applications.length} label={t.statShared} />
        <StatTile icon={UserCheck} value={placed} label={t.statPlaced} />
        <StatTile icon={Briefcase} value={openRequests} label={t.statOpen} />
        <StatTile icon={Users} value={onboarding} label={t.statOnboarding} />
      </div>

      <SectionTitle title={t.recentApplications} href="/client/candidates" linkLabel={t.seeAll} />
      {applications.length === 0 ? (
        <WhiteCard className="text-sm text-[#5b6558]">{t.noSharedYet}</WhiteCard>
      ) : (
        <ul className="space-y-2.5">
          {applications.slice(0, 5).map((app) => (
            <li key={app.id}>
              <Link href={`/client/applications/${app.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-[#10150f] shadow-sm">
                <Avatar name={`${app.candidate.firstName} ${app.candidate.lastName}`} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">
                    {app.candidate.firstName} {app.candidate.lastName}
                  </span>
                  <span className="block truncate text-xs text-[#5b6558]">
                    {app.positionApplied} · {t.sharedOn(formatPortalDate(app.share.sharedAt, lang))}
                  </span>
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
