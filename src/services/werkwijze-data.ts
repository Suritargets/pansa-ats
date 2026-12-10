import 'server-only'
/**
 * werkwijze-data.ts
 * WAT:    Leest de tabellen van de Werkwijze-pagina: aangepaste rijen uit de database, anders de standaardtekst.
 * WAAROM: Ontbreekt de tabel nog (migratie niet gedraaid) of staat de database uit, dan valt het terug op de standaardtekst.
 */
import { asc } from 'drizzle-orm'
import { db, DB_MODE } from '@/lib/db'
import { WERKWIJZE_SECTIONS, type WerkwijzeSection } from '@/lib/werkwijze-defaults'
import { werkwijzeRows } from '../../drizzle/schema'

export interface WerkwijzeTable {
  head: string[]
  /** `position` is de sleutel voor bewerken; bij standaardtekst is dat de index. */
  rows: { position: number; cells: string[] }[]
  customized: boolean
}

export async function loadWerkwijzeTables(): Promise<Record<WerkwijzeSection, WerkwijzeTable>> {
  let stored: (typeof werkwijzeRows.$inferSelect)[] = []
  if (DB_MODE !== 'demo') {
    try {
      stored = await db.select().from(werkwijzeRows).orderBy(asc(werkwijzeRows.position))
    } catch (error) {
      if (!/42P01|does not exist/i.test(String(error) + String((error as { cause?: unknown })?.cause ?? ''))) throw error
    }
  }
  const result = {} as Record<WerkwijzeSection, WerkwijzeTable>
  for (const key of Object.keys(WERKWIJZE_SECTIONS) as WerkwijzeSection[]) {
    const def = WERKWIJZE_SECTIONS[key]
    const own = stored.filter((r) => r.section === key)
    result[key] = own.length
      ? { head: def.head, rows: own.map((r) => ({ position: r.position, cells: def.head.map((_, i) => r.cells[i] ?? '') })), customized: true }
      : { head: def.head, rows: def.rows.map((cells, position) => ({ position, cells })), customized: false }
  }
  return result
}
