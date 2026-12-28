/**
 * public.ts
 * WAT:    Leesqueries voor de publieke pagina's achter de voorpagina (vacatures, trainingen, nieuws,
 *         talentenpool). Geen 'use server': alleen vanuit server components importeren.
 * WAAROM: Alles hier is bewust geanonimiseerd — geen kandidaatnamen, geen klantnamen. Een klant
 *         wordt hooguit als branche/industrie genoemd.
 */

import 'server-only'
import { and, countDistinct, desc, eq, gte, inArray, isNull, lte, or } from 'drizzle-orm'
import { db, DB_MODE } from '@/lib/db'
import { BRANCHE_SHORT_LABELS } from '@/constants/branche'
import {
  applications,
  clientVacancyRequests,
  clients,
  companies,
  jobCategories,
  trainings,
  vacancyPostings,
  type ApplicationStatus,
  type JobBranche,
  type JobScopeEntry,
  type Training,
  type VacancyRequestStatus,
} from '../../drizzle/schema'

const OPEN_VACANCY_STATUSES: VacancyRequestStatus[] = ['submitted', 'reviewing', 'approved']
const AVAILABLE_STATUSES: ApplicationStatus[] = ['new', 'in_review', 'shortlisted', 'interview', 'offer']
const NEW_WITHIN_DAYS = 14

async function guarded<T>(empty: T, fn: () => Promise<T>): Promise<T> {
  if (DB_MODE === 'demo') return empty
  return fn()
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000)
}

export interface PublicVacancy {
  id: string
  title: string
  branche: string
  brancheKey: JobBranche | null
  place: string
  quantity: number
  requirements: JobScopeEntry[]
  createdAt: Date
  isNew: boolean
  /** Door HR geschreven tekst (null = standaardtekst tonen). */
  description: string | null
  requirementsText: string | null
  offer: string | null
  closingDate: string | null
  /** Eigen foto (via /api/vacancy-image) of null = standaard branchefoto. */
  imageUrl: string | null
  slug: string | null
  seoTitle: string | null
  seoDescription: string | null
  keywords: string | null
  employmentType: string
  noindex: boolean
  publishFrom: string | null
  updatedAt: Date | null
}

const publicSelect = {
  request: clientVacancyRequests,
  jobCategory: jobCategories,
  industry: clients.industry,
  posting: vacancyPostings,
}

/** Vandaag als JJJJ-MM-DD in Suriname (UTC-3); de datum in UTC liep 3 uur voor op de plaatselijke tijd. */
const todayParamaribo = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Paramaribo' })

// Publiek alleen na expliciet publiceren op /admin/marketing: geen postingrij of published=false = niet zichtbaar.
// Daarnaast moet de aanvraag open zijn, de publicatiedatum bereikt en de einddatum niet verstreken.
const visibleCondition = () =>
  and(
    inArray(clientVacancyRequests.status, OPEN_VACANCY_STATUSES),
    eq(vacancyPostings.published, true),
    or(isNull(vacancyPostings.closingDate), gte(vacancyPostings.closingDate, todayParamaribo())),
    or(isNull(vacancyPostings.publishFrom), lte(vacancyPostings.publishFrom, todayParamaribo()))
  )

function mapPublic(row: {
  request: typeof clientVacancyRequests.$inferSelect
  jobCategory: typeof jobCategories.$inferSelect | null
  industry: string | null
  posting: typeof vacancyPostings.$inferSelect | null
}): PublicVacancy {
  const { request, jobCategory, industry, posting } = row
  return {
    id: request.id,
    title: posting?.title || jobCategory?.name || 'Diverse functies',
    branche: jobCategory ? BRANCHE_SHORT_LABELS[jobCategory.branche] : 'Overig',
    brancheKey: jobCategory?.branche ?? null,
    place: posting?.location || industry || 'Pansa Group',
    quantity: request.quantity,
    requirements: request.jobScope,
    createdAt: request.createdAt,
    isNew: request.createdAt >= daysAgo(NEW_WITHIN_DAYS),
    description: posting?.description ?? null,
    requirementsText: posting?.requirementsText ?? null,
    offer: posting?.offer ?? null,
    closingDate: posting?.closingDate ?? null,
    imageUrl: posting?.imagePath ? `/api/vacancy-image/${request.id}` : null,
    slug: posting?.slug ?? null,
    seoTitle: posting?.seoTitle ?? null,
    seoDescription: posting?.seoDescription ?? null,
    keywords: posting?.keywords ?? null,
    employmentType: posting?.employmentType ?? 'FULL_TIME',
    noindex: posting?.noindex ?? false,
    publishFrom: posting?.publishFrom ?? null,
    updatedAt: posting?.updatedAt ?? null,
  }
}

export async function listPublicVacancies(): Promise<PublicVacancy[]> {
  return guarded<PublicVacancy[]>([], async () => {
    const rows = await db
      .select(publicSelect)
      .from(clientVacancyRequests)
      .innerJoin(clients, eq(clientVacancyRequests.clientId, clients.id))
      .leftJoin(jobCategories, eq(clientVacancyRequests.jobCategoryId, jobCategories.id))
      .leftJoin(vacancyPostings, eq(vacancyPostings.requestId, clientVacancyRequests.id))
      .where(visibleCondition())
      .orderBy(desc(clientVacancyRequests.createdAt))
      .limit(50)
    return rows.map(mapPublic)
  })
}

export async function getPublicVacancy(id: string): Promise<PublicVacancy | null> {
  // Alleen zichtbare vacatures zijn publiek; een id van een gesloten/afgewezen/niet-gepubliceerde vacature geeft 404.
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  if (!isUuid && !/^[a-z0-9-]{1,80}$/.test(id)) return null
  return guarded<PublicVacancy | null>(null, async () => {
    const [row] = await db
      .select(publicSelect)
      .from(clientVacancyRequests)
      .innerJoin(clients, eq(clientVacancyRequests.clientId, clients.id))
      .leftJoin(jobCategories, eq(clientVacancyRequests.jobCategoryId, jobCategories.id))
      .leftJoin(vacancyPostings, eq(vacancyPostings.requestId, clientVacancyRequests.id))
      .where(and(isUuid ? eq(clientVacancyRequests.id, id) : eq(vacancyPostings.slug, id), visibleCondition()))
    return row ? mapPublic(row) : null
  })
}

export async function listPublicTrainings(): Promise<Training[]> {
  return guarded<Training[]>([], () => db.select().from(trainings).orderBy(trainings.title))
}

export interface TalentPoolRow {
  category: string
  branche: string
  /** Aantal voor weergave: onder de drempel tonen we een bereik zodat één persoon niet herleidbaar is. */
  available: string
}

const TALENT_POOL_MIN_COUNT = 3

function displayPoolCount(n: number): string {
  return n < TALENT_POOL_MIN_COUNT ? `1–${TALENT_POOL_MIN_COUNT - 1}` : String(n)
}

/** Beschikbare kandidaten per functie — alleen aantallen (unieke kandidaten; kleine aantallen als bereik). */
export async function getTalentPool(): Promise<{ rows: TalentPoolRow[]; total: string }> {
  return guarded<{ rows: TalentPoolRow[]; total: string }>({ rows: [], total: '0' }, async () => {
    const rows = await db
      .select({ name: jobCategories.name, branche: jobCategories.branche, value: countDistinct(applications.candidateId) })
      .from(applications)
      .innerJoin(jobCategories, eq(applications.jobCategoryId, jobCategories.id))
      .where(inArray(applications.status, AVAILABLE_STATUSES))
      .groupBy(jobCategories.id, jobCategories.name, jobCategories.branche)
      .orderBy(desc(countDistinct(applications.candidateId)), jobCategories.name)

    const [{ value: total }] = await db
      .select({ value: countDistinct(applications.candidateId) })
      .from(applications)
      .where(inArray(applications.status, AVAILABLE_STATUSES))

    return {
      rows: rows.map((r) => ({ category: r.name, branche: BRANCHE_SHORT_LABELS[r.branche], available: displayPoolCount(r.value) })),
      total: total === 0 ? '0' : displayPoolCount(total),
    }
  })
}

export interface NewsItem {
  id: string
  date: Date
  kind: 'vacature' | 'training'
  title: string
  text: string
  href: string
}

/** "Nieuws" = wat er recent bijkwam: nieuwe vacatures (30 dagen) en nieuwe trainingen (90 dagen). */
export async function listPublicNews(): Promise<NewsItem[]> {
  return guarded<NewsItem[]>([], async () => {
    const [vacancies, newTrainings] = await Promise.all([
      listPublicVacancies(),
      db.select().from(trainings).where(gte(trainings.createdAt, daysAgo(90))).orderBy(desc(trainings.createdAt)),
    ])
    const recent = daysAgo(30)
    const items: NewsItem[] = [
      ...vacancies
        .filter((v) => v.createdAt >= recent)
        .map((v) => ({
          id: `v-${v.id}`,
          date: v.createdAt,
          kind: 'vacature' as const,
          title: `${v.quantity > 1 ? `${v.quantity}× ` : ''}${v.title} gezocht`,
          text: `${v.branche} · ${v.place}`,
          href: '/vacatures',
        })),
      ...newTrainings.map((t) => ({
        id: `t-${t.id}`,
        date: t.createdAt,
        kind: 'training' as const,
        title: `Nieuwe training: ${t.title}`,
        text: t.description ?? (t.standard ? `Standaard: ${t.standard}` : ''),
        href: '/trainingen',
      })),
    ]
    return items.sort((a, b) => b.date.getTime() - a.date.getTime())
  })
}

export interface OwnApplication {
  id: string
  positionApplied: string
  companyName: string
  status: ApplicationStatus
  brancheKey: JobBranche | null
  createdAt: Date
}

/** Sollicitaties van één kandidaat (nieuwste eerst). De aanroeper geeft `session.candidateId` mee, nooit een URL-parameter. */
export async function listOwnApplications(candidateId: string): Promise<OwnApplication[]> {
  return guarded<OwnApplication[]>([], async () => {
    const rows = await db
      .select({ application: applications, company: companies.name, branche: jobCategories.branche })
      .from(applications)
      .innerJoin(companies, eq(applications.companyId, companies.id))
      .leftJoin(jobCategories, eq(applications.jobCategoryId, jobCategories.id))
      .where(eq(applications.candidateId, candidateId))
      .orderBy(desc(applications.createdAt))
    return rows.map(({ application, company, branche }) => ({
      id: application.id,
      positionApplied: application.positionApplied,
      companyName: company,
      status: application.status,
      brancheKey: branche ?? null,
      createdAt: application.createdAt,
    }))
  })
}

/** Open vacatures per branche — voor "Populaire categorieën" op de kandidaat-home. */
export function countByBranche(vacancies: PublicVacancy[]): { branche: string; brancheKey: JobBranche | null; count: number }[] {
  const map = new Map<string, { brancheKey: JobBranche | null; count: number }>()
  for (const v of vacancies) {
    const entry = map.get(v.branche) ?? { brancheKey: v.brancheKey, count: 0 }
    entry.count += v.quantity
    map.set(v.branche, entry)
  }
  return [...map.entries()].map(([branche, e]) => ({ branche, ...e })).sort((a, b) => b.count - a.count)
}
