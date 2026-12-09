/**
 * api/candidate-photo/[id]/route.ts
 * WAT:    Streamt de pasfoto van een kandidaat uit de private blob store.
 * WAAROM: Alleen ingelogde PHOTO_ROLES (admin-niveau); nooit voor clients, kandidaten of publiek.
 */

import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireSession } from '@/lib/auth'
import { checkAccess } from '@/lib/access'
import { PHOTO_ROLES } from '@/lib/roles'
import { readDocument } from '@/lib/blob'
import { candidatePhotos } from '../../../../../drizzle/schema'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireSession([...PHOTO_ROLES])
  if (!(await checkAccess('candidates', 'read'))) return new Response('Geen toegang', { status: 403 })
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Niet gevonden.' }, { status: 404 })

  const [photo] = await db.select({ path: candidatePhotos.storagePath }).from(candidatePhotos).where(eq(candidatePhotos.candidateId, id))
  if (!photo) return NextResponse.json({ error: 'Niet gevonden.' }, { status: 404 })
  const result = await readDocument(photo.path)
  if (!result || result.statusCode !== 200 || !result.stream) return NextResponse.json({ error: 'Niet gevonden.' }, { status: 404 })

  return new Response(result.stream, {
    headers: { 'Content-Type': result.blob.contentType, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  })
}
