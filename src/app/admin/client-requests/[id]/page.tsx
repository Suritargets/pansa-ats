import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft, ExternalLink } from 'lucide-react'
import { requireSession } from '@/lib/auth'
import { STAFF_ROLES } from '@/lib/roles'
import { getVacancyRequestDetail } from '@/services/queries'
import { AdminShell } from '@/components/admin/AdminShell'
import { PageHeader } from '@/components/admin/PageHeader'
import { VacancyRequestActions } from '@/components/admin/VacancyRequestActions'
import { VacancyPostingForm } from '@/components/admin/VacancyPostingForm'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDate } from '@/lib/utils'
import { branchePhoto } from '@/constants/photos'

const STATUS_LABELS = { submitted: 'Verstuurd', reviewing: 'In behandeling', approved: 'Goedgekeurd', fulfilled: 'Vervuld', rejected: 'Afgewezen' } as const

export default async function VacancyAdminDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession([...STAFF_ROLES])
  const { id } = await params
  const vacancy = await getVacancyRequestDetail(id)
  if (!vacancy) notFound()
  const posting = vacancy.posting
  const image = posting?.imagePath ? `/api/vacancy-image/${vacancy.id}` : branchePhoto(vacancy.jobCategory?.branche)
  const title = posting?.title || vacancy.jobCategory?.name || 'Vacature'

  return (
    <AdminShell session={session}>
      <PageHeader title={title} subtitle={`${vacancy.client.name} · ${vacancy.quantity}× · aangemaakt ${formatDate(vacancy.createdAt)}`}>
        <Button variant="outline" nativeButton={false} render={<Link href="/admin/client-requests" />}>
          <ChevronLeft className="size-4" />
          Alle vacatures
        </Button>
        <Button variant="outline" nativeButton={false} render={<Link href={`/vacatures/${vacancy.id}`} target="_blank" />}>
          <ExternalLink className="size-4" />
          Bekijk op website
        </Button>
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <Card>
          <CardHeader>
            <CardTitle>Publicatie en tekst</CardTitle>
          </CardHeader>
          <CardContent>
            <VacancyPostingForm
              requestId={vacancy.id}
              defaults={{
                title: posting?.title ?? '',
                location: posting?.location ?? '',
                description: posting?.description ?? '',
                requirementsText: posting?.requirementsText ?? '',
                offer: posting?.offer ?? '',
                closingDate: posting?.closingDate ?? '',
                published: posting?.published ?? true,
                hasImage: !!posting?.imagePath,
              }}
            />
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardContent className="space-y-3 pt-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" className="aspect-video w-full rounded-lg object-cover" />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Status aanvraag</span>
                <Badge variant="outline">{STATUS_LABELS[vacancy.status]}</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Op de website</span>
                <Badge variant={(posting?.published ?? true) && ['submitted', 'reviewing', 'approved'].includes(vacancy.status) ? 'default' : 'secondary'}>
                  {(posting?.published ?? true) && ['submitted', 'reviewing', 'approved'].includes(vacancy.status) ? 'Zichtbaar' : 'Verborgen'}
                </Badge>
              </div>
              <VacancyRequestActions requestId={vacancy.id} status={vacancy.status} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Aanvraag van de client</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p><span className="text-muted-foreground">Client:</span> {vacancy.client.name}</p>
              <p><span className="text-muted-foreground">Functie:</span> {vacancy.jobCategory?.name ?? '—'}</p>
              <p><span className="text-muted-foreground">Req# / RFP-ID#:</span> {vacancy.referenceNumber ?? '—'}</p>
              {vacancy.notes && <p className="whitespace-pre-line"><span className="text-muted-foreground">Notities (intern):</span> {vacancy.notes}</p>}
              {vacancy.jobScope.length > 0 && (
                <ul className="space-y-1 pt-1">
                  {vacancy.jobScope.map((entry, i) => (
                    <li key={i}><span className="font-medium">{entry.category}:</span> {entry.requirement}</li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminShell>
  )
}
