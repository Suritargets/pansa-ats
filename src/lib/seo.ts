/**
 * seo.ts
 * WAT:    Hulpjes voor zoekmachines (SEO) en taalmodellen (GEO): site-URL, slug, SEO-controle per vacature
 *         en schema.org JobPosting-data.
 * WAAROM: Eén plek, zonder server-only imports, zodat de marketingpagina (server), de formulieren en de
 *         publieke pagina's dezelfde regels gebruiken.
 */

export const SITE_NAME = 'Pansa Group'
export const FALLBACK_SITE_URL = 'https://hrm.hpsnv.com'

export function siteUrl(): string {
  const explicit = process.env.APP_URL?.trim()
  if (explicit) return explicit.replace(/\/+$/, '')
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  return vercelHost ? `https://${vercelHost}` : FALLBACK_SITE_URL
}

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export const EMPLOYMENT_TYPES: { value: string; label: string }[] = [
  { value: 'FULL_TIME', label: 'Voltijd' },
  { value: 'PART_TIME', label: 'Deeltijd' },
  { value: 'CONTRACTOR', label: 'Contractor / ZZP' },
  { value: 'TEMPORARY', label: 'Tijdelijk' },
]

export type VacancyPhase = 'concept' | 'scheduled' | 'live' | 'expired' | 'closed'

export const PHASE_LABELS: Record<VacancyPhase, string> = {
  concept: 'Niet gepubliceerd',
  scheduled: 'Gepland',
  live: 'Live',
  expired: 'Verlopen',
  closed: 'Aanvraag gesloten',
}

/** Waar staat deze vacature nu in de publicatiecyclus? `today` = yyyy-mm-dd. */
export function vacancyPhase(input: {
  requestStatus: string
  published: boolean
  publishFrom: string | null
  closingDate: string | null
}, today = new Date().toISOString().slice(0, 10)): VacancyPhase {
  if (!['submitted', 'reviewing', 'approved'].includes(input.requestStatus)) return 'closed'
  if (!input.published) return 'concept'
  if (input.closingDate && input.closingDate < today) return 'expired'
  if (input.publishFrom && input.publishFrom > today) return 'scheduled'
  return 'live'
}

export interface SeoCheck {
  label: string
  ok: boolean
  hint: string
}

/** Praktische SEO/GEO-controle voor één vacature (title 30-60, beschrijving 70-160 tekens, eigen tekst, foto, enz.). */
export function seoChecks(v: {
  title: string
  seoTitle: string | null
  seoDescription: string | null
  description: string | null
  location: string | null
  hasImage: boolean
  closingDate: string | null
  keywords: string | null
}): SeoCheck[] {
  const title = (v.seoTitle || v.title).trim()
  const desc = (v.seoDescription || '').trim()
  return [
    { label: 'Titel 30–60 tekens', ok: title.length >= 30 && title.length <= 60, hint: `Nu ${title.length} tekens. Zoekmachines knippen lange titels af.` },
    { label: 'Metabeschrijving 70–160 tekens', ok: desc.length >= 70 && desc.length <= 160, hint: desc ? `Nu ${desc.length} tekens.` : 'Nog leeg: zoekmachines kiezen dan zelf een tekst.' },
    { label: 'Eigen functieomschrijving (min. 300 tekens)', ok: (v.description ?? '').trim().length >= 300, hint: 'Een volledige tekst scoort beter en wordt door AI-assistenten beter gelezen en geciteerd.' },
    { label: 'Locatie ingevuld', ok: !!v.location?.trim(), hint: 'Nodig voor Google for Jobs en lokale zoekopdrachten.' },
    { label: 'Eigen foto', ok: v.hasImage, hint: 'Foto verbetert de weergave bij delen op social media.' },
    { label: 'Sluitingsdatum ingevuld', ok: !!v.closingDate, hint: 'Google for Jobs toont vacatures met een einddatum betrouwbaarder.' },
    { label: 'Zoekwoorden ingevuld', ok: !!v.keywords?.trim(), hint: 'Helpt bij het schrijven en bij AI-samenvattingen.' },
  ]
}

export function seoScore(checks: SeoCheck[]): number {
  return Math.round((checks.filter((c) => c.ok).length / checks.length) * 100)
}

export interface JobPostingInput {
  id: string
  slug: string | null
  title: string
  description: string
  place: string
  brancheLabel: string
  employmentType: string
  datePosted: Date
  validThrough: string | null
  imageUrl: string | null
  quantity: number
  requirementsText: string | null
  keywords: string | null
}

/** schema.org JobPosting (Google for Jobs). De klant blijft anoniem: werkgever is Pansa. */
export function jobPostingJsonLd(v: JobPostingInput): Record<string, unknown> {
  const base = siteUrl()
  const url = `${base}/vacatures/${v.slug ?? v.id}`
  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: v.title,
    description: v.description,
    identifier: { '@type': 'PropertyValue', name: SITE_NAME, value: v.id },
    datePosted: v.datePosted.toISOString().slice(0, 10),
    ...(v.validThrough ? { validThrough: v.validThrough } : {}),
    employmentType: v.employmentType,
    hiringOrganization: { '@type': 'Organization', name: 'CCC H. Pansa & Sons N.V. (Pansa Group)', sameAs: base, logo: `${base}/favicon.ico` },
    jobLocation: {
      '@type': 'Place',
      address: { '@type': 'PostalAddress', addressLocality: v.place, addressCountry: 'SR' },
    },
    industry: v.brancheLabel,
    totalJobOpenings: v.quantity,
    ...(v.requirementsText ? { qualifications: v.requirementsText } : {}),
    ...(v.keywords ? { skills: v.keywords } : {}),
    ...(v.imageUrl ? { image: `${base}${v.imageUrl}` } : {}),
    directApply: false,
    url,
  }
}
