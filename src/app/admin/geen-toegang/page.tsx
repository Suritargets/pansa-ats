/**
 * admin/geen-toegang/page.tsx
 * WAT:    Uitleg als een medewerker een onderdeel opent waarvoor hij of zij geen (of te weinig) toegang heeft.
 */

import Link from 'next/link'
import { ShieldAlert } from 'lucide-react'
import { requireSession } from '@/lib/auth'
import { STAFF_ROLES } from '@/lib/roles'
import { AREAS, LEVEL_LABELS, isAreaKey, type AccessLevel } from '@/lib/access-areas'
import { AdminShell } from '@/components/admin/AdminShell'
import { Button } from '@/components/ui/button'

export default async function NoAccessPage({ searchParams }: { searchParams: Promise<{ onderdeel?: string; niveau?: string }> }) {
  const session = await requireSession([...STAFF_ROLES])
  const { onderdeel, niveau } = await searchParams
  const area = onderdeel && isAreaKey(onderdeel) ? AREAS.find((a) => a.key === onderdeel) : null
  const level = niveau === 'edit' || niveau === 'read' ? (niveau as AccessLevel) : null

  return (
    <AdminShell session={session}>
      <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-border bg-card p-8 text-center">
        <ShieldAlert className="mx-auto size-10 text-muted-foreground" />
        <h1 className="mt-4 text-xl font-semibold text-foreground">Geen toegang</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {area ? (
            <>
              Voor <strong className="text-foreground">{area.label}</strong> heb je {level ? `niet het niveau “${LEVEL_LABELS[level]}”` : 'geen toegang'}.
            </>
          ) : (
            'Voor dit onderdeel heb je geen toegang.'
          )}{' '}
          Vraag een beheerder om je rechten aan te passen als je dit nodig hebt.
        </p>
        <Button className="mt-6" nativeButton={false} render={<Link href="/admin/dashboard" />}>
          Naar het dashboard
        </Button>
      </div>
    </AdminShell>
  )
}
