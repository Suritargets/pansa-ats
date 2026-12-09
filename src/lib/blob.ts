/**
 * blob.ts
 * WAT:    Upload en download van sollicitatiedocumenten (CV, scans, certificaten) via Vercel Blob.
 * WAAROM: Vervangt Supabase Storage. Documenten bevatten persoonsgegevens (ID, scans), dus de
 *         store staat op `access: 'private'` — downloaden kan alleen server-side (met het
 *         BLOB_READ_WRITE_TOKEN) via `/api/documents/[id]`, nooit via een kale publieke URL.
 */

import { get, put } from '@vercel/blob'

export async function uploadDocument(
  applicationId: string,
  file: File
): Promise<{ pathname: string; fileName: string }> {
  const pathname = `application-documents/${applicationId}/${crypto.randomUUID()}-${file.name}`
  const blob = await put(pathname, file, { access: 'private', addRandomSuffix: false })
  return { pathname: blob.pathname, fileName: file.name }
}

export async function readDocument(pathname: string) {
  return get(pathname, { access: 'private' })
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_VACANCY_IMAGE_BYTES = 4 * 1024 * 1024

/** Vacaturefoto in de private store; wordt publiek getoond via /api/vacancy-image/[id]. */
export async function uploadVacancyImage(requestId: string, file: File): Promise<string> {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('Alleen JPG, PNG of WebP.')
  if (file.size > MAX_VACANCY_IMAGE_BYTES) throw new Error('Afbeelding is groter dan 4 MB.')
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const pathname = `vacancy-images/${requestId}/${crypto.randomUUID()}.${ext}`
  const blob = await put(pathname, file, { access: 'private', addRandomSuffix: false })
  return blob.pathname
}
