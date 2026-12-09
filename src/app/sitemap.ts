import type { MetadataRoute } from 'next'
import { listPublicVacancies } from '@/services/public'
import { siteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const vacancies = await listPublicVacancies()
  const fixed = ['', '/vacatures', '/diensten', '/talentenpool', '/trainingen', '/nieuws', '/bedrijven', '/apply', '/request-staffing']
  return [
    ...fixed.map((path) => ({ url: `${base}${path}`, changeFrequency: 'weekly' as const, priority: path === '' ? 1 : 0.7 })),
    ...vacancies
      .filter((v) => !v.noindex)
      .map((v) => ({
        url: `${base}/vacatures/${v.slug ?? v.id}`,
        lastModified: v.updatedAt ?? v.createdAt,
        changeFrequency: 'weekly' as const,
        priority: 0.9,
      })),
  ]
}
