/**
 * vacatures/page.tsx
 * WAT:    Publieke vacaturelijst in het ontwerp van de voorpagina: foto-kop, zoekbalk, branchefilters,
 *         sorteren en donkere vacaturekaarten. Voor iedereen zichtbaar.
 * WAAROM: Bron zijn de gepubliceerde vacatures, zonder klantnaam en zonder persoonsgegevens.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowDownUp, ChevronRight, Search } from 'lucide-react'
import { getSession } from '@/lib/auth'
import { listPublicVacancies } from '@/services/public'
import { RegistrationShell } from '@/components/landing/RegistrationShell'
import { VacancyTechCard } from '@/components/portal/VacancyCard'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Vacatures in Suriname | Pansa Group',
  description: 'Bekijk openstaande vacatures bij Pansa Group in Suriname: mijnbouw, industrie, techniek en meer. Solliciteer online.',
  alternates: { canonical: '/vacatures' },
}

export default async function VacaturesPage({
  searchParams,
}: {
  searchParams: Promise<{ branche?: string; q?: string; sort?: string }>
}) {
  const { branche, q, sort } = await searchParams
  const [session, all] = await Promise.all([getSession(), listPublicVacancies()])

  const brancheNames = [...new Set(all.map((v) => v.branche))].sort()
  const query = q?.trim().toLowerCase() ?? ''
  const filtered = all
    .filter((v) => !branche || v.branche === branche)
    .filter((v) => !query || `${v.title} ${v.branche} ${v.place}`.toLowerCase().includes(query))
  const vacancies = sort === 'az' ? [...filtered].sort((a, b) => a.title.localeCompare(b.title)) : filtered

  const href = (patch: Record<string, string | undefined>) => {
    const params = new URLSearchParams()
    const next = { branche, q, sort, ...patch }
    for (const [key, value] of Object.entries(next)) if (value) params.set(key, value)
    const qs = params.toString()
    return `/vacatures${qs ? `?${qs}` : ''}`
  }

  const isCandidate = session?.role === 'candidate'
  const chips = [
    { label: 'Alle', href: href({ branche: undefined }), active: !branche },
    ...brancheNames.map((name) => ({ label: name, href: href({ branche: name }), active: branche === name })),
  ]

  return (
    <RegistrationShell
      mode="werkzoeken"
      eyebrow="Werken bij Pansa"
      title="Vacatures"
      intro="Vind je volgende uitdaging in mijnbouw, industrie en techniek. Kies een vacature en solliciteer direct online."
      aside={false}
      card={false}
      loginHref={isCandidate ? '/candidate/home' : undefined}
      loginLabel={isCandidate ? 'Mijn portaal' : 'Inloggen'}
    >
      <form action="/vacatures" className="clip-tech-sm mb-4 flex items-center gap-3 bg-[#121812] px-4 py-3 ring-1 ring-white/10">
        <Search className="size-5 shrink-0 text-[var(--color-brand-lime)]" />
        <input
          name="q"
          defaultValue={q ?? ''}
          placeholder="Zoek op functie, branche of plaats…"
          className="min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-white/45"
        />
        {branche && <input type="hidden" name="branche" value={branche} />}
        <button type="submit" className="bg-[var(--color-brand-lime)] px-4 py-1.5 text-sm font-bold text-[#0b100c] uppercase hover:opacity-90">
          Zoek
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <Link
            key={chip.label}
            href={chip.href}
            className={cn(
              'px-4 py-1.5 text-sm font-semibold transition-colors',
              chip.active ? 'bg-[var(--color-brand-lime)] text-[#0b100c]' : 'bg-white/10 text-white/85 hover:bg-white/20',
            )}
          >
            {chip.label}
          </Link>
        ))}
      </div>

      <div className="mt-6 mb-4 flex items-center justify-between">
        <p className="text-sm text-white/75">
          {vacancies.length} {vacancies.length === 1 ? 'vacature' : 'vacatures'} gevonden
        </p>
        <Link
          href={href({ sort: sort === 'az' ? undefined : 'az' })}
          className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 text-sm font-medium text-white/85 hover:bg-white/20"
        >
          <ArrowDownUp className="size-3.5" />
          {sort === 'az' ? 'Nieuwste eerst' : 'A–Z'}
        </Link>
      </div>

      {vacancies.length === 0 ? (
        <div className="clip-tech bg-[#121812] p-8 text-center ring-1 ring-white/10">
          <p className="text-lg text-white/90">Geen vacatures gevonden{branche || query ? ' met deze filters' : ''}.</p>
          <p className="mt-1 text-sm text-white/60">Solliciteer open — we nemen contact op zodra er een passende plek is.</p>
          <Link
            href="/apply"
            className="clip-tab mt-5 inline-flex items-center gap-1 bg-[var(--color-brand-lime)] px-6 py-3 text-sm font-bold text-[#0b100c] uppercase"
          >
            Open solliciteren
            <ChevronRight className="size-4" />
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {vacancies.map((vacancy) => (
            <li key={vacancy.id}>
              <VacancyTechCard vacancy={vacancy} />
            </li>
          ))}
        </ul>
      )}
    </RegistrationShell>
  )
}
