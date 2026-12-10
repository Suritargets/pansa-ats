'use server'

/**
 * werkwijze.ts
 * WAT:    Server Actions om de tabellen op de Werkwijze-pagina te bewerken (rij wijzigen, toevoegen, verwijderen, terug naar standaard).
 * WAAROM: Bij de eerste wijziging van een tabel wordt de standaardtekst eerst naar de database gekopieerd, zodat er niets verdwijnt.
 */

import { revalidatePath } from 'next/cache'
import { and, eq, max } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { logAuditEvent } from '@/lib/audit'
import { WERKWIJZE_SECTIONS, type WerkwijzeSection } from '@/lib/werkwijze-defaults'
import { werkwijzeRows } from '../../drizzle/schema'
import type { ServiceResult } from '@/lib/service-result'

const isSection = (v: string): v is WerkwijzeSection => v in WERKWIJZE_SECTIONS

function readCells(section: WerkwijzeSection, fd: FormData): string[] | null {
  const cells = WERKWIJZE_SECTIONS[section].head.map((_, i) => String(fd.get(`cell${i}`) ?? '').trim().slice(0, 1500))
  return cells[0] ? cells : null
}

async function materialize(section: WerkwijzeSection): Promise<void> {
  const [existing] = await db.select({ id: werkwijzeRows.id }).from(werkwijzeRows).where(eq(werkwijzeRows.section, section)).limit(1)
  if (existing) return
  await db.insert(werkwijzeRows).values(WERKWIJZE_SECTIONS[section].rows.map((cells, position) => ({ section, position, cells })))
}

async function run(section: string, fn: (s: WerkwijzeSection) => Promise<ServiceResult<null>>, action: string): Promise<ServiceResult<null>> {
  const session = await requireAccess('help', 'edit')
  if (!isSection(section)) return { success: false, error: 'Onbekend onderdeel.' }
  try {
    const result = await fn(section)
    if (result.success) {
      await logAuditEvent(session, action, { entityType: 'werkwijze', entityId: undefined, metadata: { section } })
      revalidatePath('/admin/werkwijze')
    }
    return result
  } catch (error) {
    console.error('[werkwijze]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}

export async function updateWerkwijzeRow(section: string, position: number, fd: FormData): Promise<ServiceResult<null>> {
  return run(section, async (s) => {
    const cells = readCells(s, fd)
    if (!cells) return { success: false, error: 'De eerste kolom is verplicht.' }
    await materialize(s)
    await db.update(werkwijzeRows).set({ cells, updatedAt: new Date() }).where(and(eq(werkwijzeRows.section, s), eq(werkwijzeRows.position, position)))
    return { success: true, data: null }
  }, 'werkwijze_row_updated')
}

export async function addWerkwijzeRow(section: string, fd: FormData): Promise<ServiceResult<null>> {
  return run(section, async (s) => {
    const cells = readCells(s, fd)
    if (!cells) return { success: false, error: 'De eerste kolom is verplicht.' }
    await materialize(s)
    const [{ top }] = await db.select({ top: max(werkwijzeRows.position) }).from(werkwijzeRows).where(eq(werkwijzeRows.section, s))
    await db.insert(werkwijzeRows).values({ section: s, position: (top ?? -1) + 1, cells })
    return { success: true, data: null }
  }, 'werkwijze_row_added')
}

export async function deleteWerkwijzeRow(section: string, position: number): Promise<ServiceResult<null>> {
  return run(section, async (s) => {
    await materialize(s)
    await db.delete(werkwijzeRows).where(and(eq(werkwijzeRows.section, s), eq(werkwijzeRows.position, position)))
    return { success: true, data: null }
  }, 'werkwijze_row_deleted')
}

export async function resetWerkwijzeSection(section: string): Promise<ServiceResult<null>> {
  return run(section, async (s) => {
    await db.delete(werkwijzeRows).where(eq(werkwijzeRows.section, s))
    return { success: true, data: null }
  }, 'werkwijze_section_reset')
}
