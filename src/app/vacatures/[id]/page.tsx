/**
 * vacatures/[id]/page.tsx
 * WAT:    Vacaturedetail (mobiel ontwerp 04): foto-kop met terug/delen, titel + "Nieuw", plaats, tags,
 *         functieomschrijving, vereisten (job scope van de client) en een vaste "Solliciteer nu"-knop.
 * WAAROM: Er is geen vrije omschrijving per aanvraag opgeslagen (de notities van de client zijn intern en
 *         worden nooit getoond). De omschrijving is daarom een neutrale tekst per branche; de vereisten
 *         komen uit de gestructureerde job scope.
 */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Check, MapPin, Send, Tag, Clock, CalendarDays } from 'lucide-react'
import { getSession } from '@/lib/auth'
import { getPublicVacancy } from '@/services/public'
import { RegistrationShell } from '@/components/landing/RegistrationShell'
import { daysAgoLabel } from '@/components/portal/VacancyCard'
import { branchePhoto } from '@/constants/photos'
import { formatDate } from '@/lib/utils'
import type { Metadata } from 'next'
import { jobPostingJsonLd, siteUrl, SITE_NAME } from '@/lib/seo'

function plainDescription(v: NonNullable<Awaited<ReturnType<typeof getPublicVacancy>>>): string {
  return (
    v.description ??
    `Als ${v.title.toLowerCase()} werk je in de sector ${v.branche.toLowerCase()} bij een van de clients van CCC H. Pansa & Sons N.V. Pansa begeleidt je van registratie tot inductie en de eerste werkdagen on site.`
  )
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const v = await getPublicVacancy(id)
  if (!v) return { title: 'Vacature niet gevonden', robots: { index: false } }
  const base = siteUrl()
  const canonical = `${base}/vacatures/${v.slug ?? v.id}`
  const title = v.seoTitle || `${v.title} in ${v.place}`
  const description = (v.seoDescription || plainDescription(v)).replace(/\s+/g, ' ').slice(0, 160)
  const image = v.imageUrl ? `${base}${v.imageUrl}` : `${base}${branchePhoto(v.brancheKey)}`
  return {
    title: `${title} | ${SITE_NAME}`,
    description,
    keywords: v.keywords ?? undefined,
    alternates: { canonical },
    robots: v.noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { type: 'website', title, description, url: canonical, siteName: SITE_NAME, images: [{ url: image }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  }
}

export default async function VacancyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [session, vacancy] = await Promise.all([getSession(), getPublicVacancy(id)])
  if (!vacancy) notFound()
  const isCandidate = session?.role === 'candidate'
  const jsonLd = jobPostingJsonLd({
    id: vacancy.id,
    slug: vacancy.slug,
    title: vacancy.title,
    description: plainDescription(vacancy),
    place: vacancy.place,
    brancheLabel: vacancy.branche,
    employmentType: vacancy.employmentType,
    datePosted: vacancy.publishFrom ? new Date(vacancy.publishFrom) : vacancy.createdAt,
    validThrough: vacancy.closingDate,
    imageUrl: vacancy.imageUrl,
    quantity: vacancy.quantity,
    requirementsText: vacancy.requirementsText,
    keywords: vacancy.keywords,
  })

  const aside = (
    <>
      <div className="clip-tech bg-[#121812] p-5 ring-1 ring-white/10">
        <h2 className="font-heading text-2xl leading-none font-semibold tracking-wide text-[var(--mode)] uppercase">Interesse?</h2>
        <p className="mt-3 text-sm text-white/85">Solliciteer in enkele minuten online. Pansa HR neemt daarna contact met je op.</p>
        <Link
          href="/apply"
          className="clip-tab mt-4 flex items-center justify-center gap-2 bg-[var(--mode)] px-6 py-3.5 text-base font-bold text-[#0b100c] uppercase hover:opacity-90"
        >
          <Send className="size-5" />
          Solliciteer nu
        </Link>
      </div>
      <div className="clip-tech bg-[#121812] p-5 ring-1 ring-white/10">
        <h2 className="font-heading text-2xl leading-none font-semibold tracking-wide text-white uppercase">Kerngegevens</h2>
        <ul className="mt-4 space-y-3 text-sm text-white/85">
          <li className="flex items-center gap-2.5"><MapPin className="size-4 shrink-0 text-[var(--mode)]" />{vacancy.place}, Suriname</li>
          <li className="flex items-center gap-2.5"><Tag className="size-4 shrink-0 text-[var(--mode)]" />{vacancy.branche}</li>
          <li className="flex items-center gap-2.5"><Clock className="size-4 shrink-0 text-[var(--mode)]" />Geplaatst {daysAgoLabel(vacancy.createdAt)}</li>
          {vacancy.quantity > 1 && <li className="flex items-center gap-2.5"><Check className="size-4 shrink-0 text-[var(--mode)]" />{vacancy.quantity} plekken</li>}
          {vacancy.closingDate && (
            <li className="flex items-center gap-2.5"><CalendarDays className="size-4 shrink-0 text-[var(--mode)]" />Reageren t/m {formatDate(new Date(vacancy.closingDate))}</li>
          )}
        </ul>
      </div>
    </>
  )

  return (
    <RegistrationShell
      mode="werkzoeken"
      eyebrow={`${vacancy.branche} · ${vacancy.place}`}
      title={vacancy.title}
      aside={aside}
      imageUrl={vacancy.imageUrl ?? branchePhoto(vacancy.brancheKey)}
      backHref="/vacatures"
      backLabel="Terug naar vacatures"
      loginHref={isCandidate ? '/candidate/home' : undefined}
      loginLabel={isCandidate ? 'Mijn portaal' : 'Inloggen'}
    >
      {!vacancy.noindex && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      )}
      <h2 className="font-heading text-3xl leading-none font-semibold tracking-wide uppercase">Functieomschrijving</h2>
      {vacancy.description ? (
        <p className="mt-3 leading-relaxed whitespace-pre-line text-[#10150f]/85">{vacancy.description}</p>
      ) : (
        <p className="mt-3 leading-relaxed text-[#10150f]/85">{plainDescription(vacancy)} De exacte taken en het rooster bespreken we tijdens je sollicitatiegesprek.</p>
      )}

      <h2 className="mt-8 font-heading text-3xl leading-none font-semibold tracking-wide uppercase">Vereisten</h2>
      {vacancy.requirementsText && <p className="mt-3 leading-relaxed whitespace-pre-line text-[#10150f]/85">{vacancy.requirementsText}</p>}
      {vacancy.requirements.length === 0 && !vacancy.requirementsText ? (
        <p className="mt-3 text-[#10150f]/75">De client heeft nog geen specifieke eisen opgegeven. Geldig bewijs van goed gedrag en ID zijn altijd vereist.</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {vacancy.requirements.map((requirement, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center bg-[var(--color-brand-lime)] text-[#0b100c]">
                <Check className="size-3.5" strokeWidth={3} />
              </span>
              <span>
                <span className="text-sm text-[#10150f]/60">{requirement.category}</span>
                <span className="block text-[#10150f]/90">{requirement.requirement}</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {vacancy.offer && (
        <>
          <h2 className="mt-8 font-heading text-3xl leading-none font-semibold tracking-wide uppercase">Wat wij bieden</h2>
          <p className="mt-3 leading-relaxed whitespace-pre-line text-[#10150f]/85">{vacancy.offer}</p>
        </>
      )}

      <Link
        href="/apply"
        className="clip-tab mt-8 inline-flex items-center gap-2 bg-[var(--color-brand-lime)] px-6 py-3.5 text-base font-bold text-[#0b100c] uppercase lg:hidden"
      >
        <Send className="size-5" />
        Solliciteer nu
      </Link>
    </RegistrationShell>
  )
}
