/**
 * api/documents/[id]/route.ts
 * WAT:    Streamt een document (CV, scan, ID, certificaat) uit de private Vercel Blob store.
 * WAAROM: De store staat op `access: 'private'` — dit is de enige plek waar een document
 *         gelezen kan worden, en alleen voor ingelogde staff.
 */

import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { checkAccess } from '@/lib/access'
import { readDocument } from '@/lib/blob'
import { getDocumentById, getDocumentByIdScoped } from '@/services/queries'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  // Staff met toegang tot Sollicitaties leest elk document (ook ID-stukken; alleen toegang tot Kandidaten volstaat niet); een kandidaat alleen documenten van zijn eigen sollicitaties
  // (scope komt uit de sessie, nooit uit de URL).
  const session = await requireSession(['super_admin', 'hr_staff', 'recruiter', 'marketing', 'candidate'])

  if (session.role !== 'candidate' && !(await checkAccess('applications', 'read'))) {
    return NextResponse.json({ error: 'Geen toegang.' }, { status: 403 })
  }

  const { id } = await params
  const doc =
    session.role === 'candidate'
      ? session.candidateId
        ? await getDocumentByIdScoped(id, { candidateId: session.candidateId })
        : null
      : await getDocumentById(id)
  if (!doc) return NextResponse.json({ error: 'Document niet gevonden.' }, { status: 404 })

  const result = await readDocument(doc.storagePath)
  if (!result || result.statusCode !== 200 || !result.stream) {
    return NextResponse.json({ error: 'Document kon niet worden opgehaald.' }, { status: 404 })
  }

  return new Response(result.stream, {
    headers: {
      'Content-Type': result.blob.contentType,
      'Content-Disposition': `inline; filename="${doc.fileName.replace(/"/g, '')}"`,
      'Cache-Control': 'private, max-age=0, no-store',
    },
  })
}
