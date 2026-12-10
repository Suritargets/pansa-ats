'use server'

/**
 * crm-quick.ts
 * WAT:    Snelle wijziging vanuit het overzicht (zijpaneel) van een client of leverancier — zonder redirect.
 * WAAROM: De volledige acties in crm.ts sturen door naar de detailpagina en overschrijven ook adres en
 *         notities. Hier worden alleen de velden van het snelle formulier bijgewerkt.
 */

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { clients, suppliers, type ClientStatus, type SupplierKind } from '../../drizzle/schema'
import type { ServiceResult } from '@/lib/service-result'

const CLIENT_STATUSES: ClientStatus[] = ['prospect', 'active', 'inactive']
const SUPPLIER_KINDS: SupplierKind[] = ['medical', 'staffing', 'insurance', 'training', 'government', 'other']

const text = (formData: FormData, key: string, max = 200) => String(formData.get(key) ?? '').trim().slice(0, max) || null

export async function quickUpdateClient(id: string, formData: FormData): Promise<ServiceResult<null>> {
  await requireAccess('clients', 'edit')
  const name = text(formData, 'name')
  if (!name) return { success: false, error: 'Vul een naam in.' }
  const status = String(formData.get('status') ?? '') as ClientStatus
  if (!CLIENT_STATUSES.includes(status)) return { success: false, error: 'Kies een geldige status.' }
  try {
    await db
      .update(clients)
      .set({
        name,
        status,
        industry: text(formData, 'industry'),
        contactName: text(formData, 'contactName'),
        contactEmail: text(formData, 'contactEmail'),
        contactPhone: text(formData, 'contactPhone', 50),
        updatedAt: new Date(),
      })
      .where(eq(clients.id, id))
    revalidatePath('/admin/clients')
    revalidatePath(`/admin/clients/${id}`)
    return { success: true, data: null }
  } catch (error) {
    console.error('[crm-quick.client]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}

export async function quickUpdateSupplier(id: string, formData: FormData): Promise<ServiceResult<null>> {
  await requireAccess('suppliers', 'edit')
  const name = text(formData, 'name')
  if (!name) return { success: false, error: 'Vul een naam in.' }
  const kind = String(formData.get('kind') ?? '') as SupplierKind
  if (!SUPPLIER_KINDS.includes(kind)) return { success: false, error: 'Kies een geldig type.' }
  try {
    await db
      .update(suppliers)
      .set({
        name,
        kind,
        contactName: text(formData, 'contactName'),
        contactEmail: text(formData, 'contactEmail'),
        contactPhone: text(formData, 'contactPhone', 50),
        updatedAt: new Date(),
      })
      .where(eq(suppliers.id, id))
    revalidatePath('/admin/suppliers')
    revalidatePath(`/admin/suppliers/${id}`)
    return { success: true, data: null }
  } catch (error) {
    console.error('[crm-quick.supplier]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}
