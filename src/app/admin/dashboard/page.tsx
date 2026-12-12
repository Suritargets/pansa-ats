/**
 * admin/dashboard/page.tsx
 * WAT:    KPI-dashboard in het Pansa-ontwerp: fotokop, vier KPI-kaarten met trend, sollicitaties per
 *         maand, kandidaten per status, top functies, de twee 90%-doelen uit het HR-proces, de
 *         pipeline per status (doorklikbaar) en de aandachtspunten (contracten/badges/proeftijd).
 * WAAROM: De 90%-doelen zijn statische doelwaarden uit PGC-HR-PR-0501-05 — er is geen veld dat
 *         "voldeed aan klanteisen" vastlegt, dus ze worden niet gemeten.
 */

import Link from 'next/link'
import { BarChart3, Building2, CalendarClock, ClipboardList, Hourglass, FileSignature, IdCard, Target, UserCheck, Users } from 'lucide-react'
import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { getDashboardOverview } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { BarChart, DonutChart, HorizontalBars, Sparkline } from '@/components/admin/charts'
import { KpiCard } from '@/components/admin/KpiCard'
import { PageHero } from '@/components/admin/PageHero'
import { PipelineTiles } from '@/components/admin/PipelineTiles'
import { YearSelect } from '@/components/admin/YearSelect'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ApplicationStatus } from '@/types/database'

const STATUS_COLORS: Record<ApplicationStatus, string> = {
  new: '#0d4726',
  in_review: '#1c9848',
  shortlisted: '#8cc63f',
  interview: '#c6d93f',
  offer: '#f8cc39',
  onboarding: '#7e57c2',
  active: '#2e7d32',
  rejected: '#ef5350',
  withdrawn: '#9e9e9e',
}

export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const session = await requireAccess('dashboard', 'read')
  const { year } = await searchParams
  const data = await getDashboardOverview(year ? Number(year) : undefined)
  const { kpis, alerts } = data
  const access = await getAccessMap(session)
  // Links alleen als de medewerker het doelonderdeel mag openen.
  const link = (area: 'applications' | 'clients' | 'candidates' | 'contracts', href: string) => (atLeast(access[area], 'read') ? href : undefined)
  const counts = Object.fromEntries(data.statusBreakdown.map((s) => [s.status, s.count])) as Partial<Record<ApplicationStatus, number>>
  const totalThisYear = data.applicationsPerMonth.reduce((a, b) => a + b, 0)

  return (
    <AdminShell session={session}>
      <PageHero
        title="Dashboard"
        subtitle="Realtime inzicht in sollicitaties, plaatsingen en prestaties."
        action={<YearSelect years={data.years} value={data.year} />}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={ClipboardList} value={kpis.applications.value} label="Totaal sollicitaties" href={link('applications', '/admin/applications')} trend={{ delta: kpis.applications.deltaPct, unit: '%' }} bars={kpis.applications.series} />
        <KpiCard icon={UserCheck} value={kpis.placed.value} label="Actief geplaatst" href={link('applications', '/admin/applications?status=active')} trend={{ delta: kpis.placed.deltaPct, unit: '%' }} bars={kpis.placed.series} />
        <KpiCard icon={Building2} value={kpis.clients.value} label="Clienten" href={link('clients', '/admin/clients')} trend={{ delta: kpis.clients.deltaPct, unit: '%' }} bars={kpis.clients.series} />
        <KpiCard icon={Users} value={kpis.candidates.value} label="Kandidaten" href={link('candidates', '/admin/candidates')} trend={{ delta: kpis.candidates.deltaPct, unit: '%' }} bars={kpis.candidates.series} />
      </div>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[1.3fr_1fr_0.9fr]">
        <Card className="rounded-2xl shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <BarChart3 className="size-5 text-primary" />
              Sollicitaties per maand
              <span className="ml-auto text-sm font-normal text-muted-foreground">
                {data.year} · {totalThisYear} totaal
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart labels={data.monthLabels} values={data.applicationsPerMonth} unit="sollicitaties" />
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">Kandidaten per status</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 items-center">
            <DonutChart
              slices={data.statusBreakdown.map((s) => ({ key: s.status, label: s.label, count: s.count, color: STATUS_COLORS[s.status], href: link('applications', `/admin/applications?status=${s.status}`) }))}
              totalLabel="totaal"
            />
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">Top functies</CardTitle>
          </CardHeader>
          <CardContent>
            {data.topPositions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nog geen sollicitaties.</p>
            ) : (
              <HorizontalBars rows={data.topPositions.map((p) => ({ label: p.position, value: p.count, href: link('applications', `/admin/applications?search=${encodeURIComponent(p.position)}`) }))} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <GoalCard title="Doel – geschiktheid nieuwe krachten" text="van de nieuwe krachten voldoet aan de gestelde eisen van de klant." />
        <GoalCard title="Doel – prestatie nieuwe krachten" text="van de beoordeelde nieuwe krachten presteert naar tevredenheid van de klant." />
      </div>

      <h2 className="mt-5 mb-2 text-lg font-semibold text-foreground">Pipeline per status</h2>
      <PipelineTiles counts={counts} />

      <div className="mt-5 mb-2 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Aandachtspunten</h2>
        <Link href="/admin/contracts" className="text-sm text-primary hover:underline">
          Naar contracten &amp; badges
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={FileSignature} label="Contracten die aflopen" href={link('contracts', '/admin/contracts')} value={alerts.contractsEndingSoon} warn />
        <KpiCard icon={IdCard} label="RGM-badges die vervallen" href={link('contracts', '/admin/contracts')} value={alerts.badgesExpiringSoon} warn />
        <KpiCard icon={CalendarClock} label="Proeftijdevaluaties aan de beurt" href={link('contracts', '/admin/contracts')} value={alerts.probationEvaluationsDue} warn />
        <KpiCard icon={Hourglass} label="Sollicitaties stilstaand >14 dagen" href={link('applications', '/admin/applications')} value={alerts.stalledApplications} warn />
      </div>
    </AdminShell>
  )
}

function GoalCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-card p-4 shadow-sm ring-1 ring-foreground/8">
      <div className="flex items-start gap-3">
        <Target className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="mt-1 font-heading text-3xl leading-none font-semibold text-foreground">≥ 90%</p>
          <p className="mt-1 text-sm text-muted-foreground">{text}</p>
        </div>
        <Sparkline values={[82, 88, 86, 91, 90, 94, 92, 95]} className="h-10 w-40 shrink-0 text-primary" />
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground/70">Doelwaarde uit het HR-proces (PGC-HR-PR-0501-05); nog niet live gemeten.</p>
    </div>
  )
}
