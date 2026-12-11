import Link from 'next/link'
import { Eye, Pencil, Plus } from 'lucide-react'
import { getAccessMap, requireAccess } from '@/lib/access'
import { atLeast } from '@/lib/access-areas'
import { QuickPostingEdit } from '@/components/admin/QuickMoreForms'
import { listVacanciesForMarketing } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { PageHeader } from '@/components/admin/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/utils'
import { PHASE_LABELS, seoChecks, seoScore, siteUrl, vacancyPhase } from '@/lib/seo'

export default async function MarketingPage() {
  const session = await requireAccess('marketing', 'read')
  const rows = await listVacanciesForMarketing()
  const base = siteUrl()
  const canEdit = atLeast((await getAccessMap(session)).marketing, 'edit')

  const items = rows.map(({ request, jobCategory, posting }) => {
    const title = posting?.title || jobCategory?.name || 'Vacature'
    const phase = vacancyPhase({ requestStatus: request.status, published: posting?.published ?? false, publishFrom: posting?.publishFrom ?? null, closingDate: posting?.closingDate ?? null })
    const score = seoScore(
      seoChecks({
        title,
        seoTitle: posting?.seoTitle ?? null,
        seoDescription: posting?.seoDescription ?? null,
        description: posting?.description ?? null,
        location: posting?.location ?? null,
        hasImage: !!posting?.imagePath,
        closingDate: posting?.closingDate ?? null,
        keywords: posting?.keywords ?? null,
      })
    )
    return { id: request.id, title, phase, score, posting }
  })
  const live = items.filter((i) => i.phase === 'live').length
  const scheduled = items.filter((i) => i.phase === 'scheduled').length

  return (
    <AdminShell session={session}>
      <PageHeader title="Marketing" subtitle={`${live} live · ${scheduled} gepland · vindbaar voor zoekmachines en AI`} count={items.length}>
        <Button nativeButton={false} render={<Link href="/admin/client-requests/new" />}>
          <Plus className="size-4" />
          Nieuwe vacature
        </Button>
      </PageHeader>

      <div className="mb-5 grid gap-3 text-sm sm:grid-cols-3">
        <a href={`${base}/sitemap.xml`} target="_blank" rel="noreferrer" className="rounded-xl border border-border bg-card p-3 hover:bg-muted">
          <span className="block font-semibold">sitemap.xml</span>
          <span className="text-xs text-muted-foreground">Alle live vacatures voor Google en Bing</span>
        </a>
        <a href={`${base}/llms.txt`} target="_blank" rel="noreferrer" className="rounded-xl border border-border bg-card p-3 hover:bg-muted">
          <span className="block font-semibold">llms.txt</span>
          <span className="text-xs text-muted-foreground">Overzicht voor AI-assistenten (ChatGPT, Claude, Perplexity)</span>
        </a>
        <a href={`${base}/llms-full.txt`} target="_blank" rel="noreferrer" className="rounded-xl border border-border bg-card p-3 hover:bg-muted">
          <span className="block font-semibold">llms-full.txt</span>
          <span className="text-xs text-muted-foreground">Volledige tekst van alle live vacatures</span>
        </a>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vacature</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Plaatsen van – tot</TableHead>
              <TableHead>SEO/GEO</TableHead>
              <TableHead>URL</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">Nog geen vacatures.</TableCell>
              </TableRow>
            )}
            {items.map((i) => (
              <TableRow key={i.id}>
                <TableCell className="font-medium text-foreground">{i.title}</TableCell>
                <TableCell>
                  <Badge variant={i.phase === 'live' ? 'default' : 'secondary'}>{PHASE_LABELS[i.phase]}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {i.posting?.publishFrom ? formatDate(i.posting.publishFrom) : 'direct'} – {i.posting?.closingDate ? formatDate(i.posting.closingDate) : 'geen einddatum'}
                </TableCell>
                <TableCell className={i.score >= 70 ? 'text-green-700' : 'text-muted-foreground'}>{i.score}%</TableCell>
                <TableCell className="max-w-48 truncate text-xs text-muted-foreground">/vacatures/{i.posting?.slug ?? i.id.slice(0, 8)}</TableCell>
                <TableCell>
                  <span className="inline-flex gap-1">
                    {canEdit && (
                      <QuickPostingEdit
                        posting={{ requestId: i.id, title: i.title, published: i.posting?.published ?? false, publishFrom: i.posting?.publishFrom ?? null, closingDate: i.posting?.closingDate ?? null }}
                      />
                    )}
                    {i.phase === 'live' && (
                      <Button variant="ghost" size="icon-sm" title="Bekijk op de website" nativeButton={false} render={<Link href={`/vacatures/${i.posting?.slug ?? i.id}`} target="_blank" aria-label={`${i.title} op de website bekijken`} />}>
                        <Eye className="size-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon-sm" title="Volledig bewerken" nativeButton={false} render={<Link href={`/admin/client-requests/${i.id}`} aria-label={`${i.title} bewerken`} />}>
                      <Pencil className="size-4" />
                    </Button>
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AdminShell>
  )
}
