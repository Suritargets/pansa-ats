/**
 * api/vacancy-image/[id]/route.ts
 * WAT:    Streamt de foto van een vacature uit de private blob store.
 * WAAROM: Publiek leesbaar, maar alleen voor zichtbare (gepubliceerde, open) vacatures; staff ziet alles.
 */

import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { STAFF_ROLES } from '@/lib/roles'
import { readDocument } from '@/lib/blob'
import { getPublicVacancy } from '@/services/public'
import { vacancyPostings } from '../../../../../drizzle/schema'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ error: 'Niet gevonden.' }, { status: 404 })

  const session = await getSession()
  const isStaff = !!session && (STAFF_ROLES as readonly string[]).includes(session.role)
  if (!isStaff && !(await getPublicVacancy(id))) return NextResponse.json({ error: 'Niet gevonden.' }, { status: 404 })

  const [posting] = await db.select({ path: vacancyPostings.imagePath }).from(vacancyPostings).where(eq(vacancyPostings.requestId, id))
  if (!posting?.path) return NextResponse.json({ error: 'Niet gevonden.' }, { status: 404 })

  const result = await readDocument(posting.path)
  if (!result || result.statusCode !== 200 || !result.stream) return NextResponse.json({ error: 'Niet gevonden.' }, { status: 404 })
  return new Response(result.stream, {
    headers: { 'Content-Type': result.blob.contentType, 'Cache-Control': isStaff ? 'private, no-store' : 'public, max-age=300' },
  })
}
