'use server'

/**
 * api-keys.ts
 * WAT:    Server Actions voor beheer van publieke API-sleutels — alleen super_admin.
 * WAAROM: Typed-object actions (i.p.v. FormData) omdat de ruwe sleutel eenmalig moet
 *         worden teruggegeven aan de client om te tonen — daarna is alleen de hash bekend.
 */

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { generateApiKey } from '@/lib/api-keys'
import { logAuditEvent } from '@/lib/audit'
import type { ServiceResult } from '@/lib/service-result'
import { apiKeys, apiKeyScopeEnum, type ApiKeyScope } from '../../drizzle/schema'

export async function createApiKey(
  name: string,
  scopes: ApiKeyScope[]
): Promise<ServiceResult<{ id: string; key: string; prefix: string }>> {
  const session = await requireAccess('integrations', 'edit')
  if (!name.trim() || scopes.length === 0) {
    return { success: false, error: 'Naam en minstens één scope zijn verplicht.' }
  }

  const { key, prefix, hash } = generateApiKey()
  const [created] = await db
    .insert(apiKeys)
    .values({ name: name.trim(), keyPrefix: prefix, keyHash: hash, scopes, createdBy: session.userId })
    .returning({ id: apiKeys.id })

  await logAuditEvent(session, 'api_key_created', { entityType: 'api_key', entityId: created.id, metadata: { name, scopes } })
  revalidatePath('/admin/settings/api-keys')

  return { success: true, data: { id: created.id, key, prefix } }
}

export async function revokeApiKey(id: string): Promise<void> {
  const session = await requireAccess('integrations', 'edit')
  await db.update(apiKeys).set({ active: false }).where(eq(apiKeys.id, id))
  await logAuditEvent(session, 'api_key_revoked', { entityType: 'api_key', entityId: id })
  revalidatePath('/admin/settings/api-keys')
}

/** Naam en scopes wijzigen. De sleutel zelf blijft gelijk en kan niet opnieuw getoond worden. */
export async function updateApiKey(id: string, formData: FormData): Promise<ServiceResult<null>> {
  const session = await requireAccess('integrations', 'edit')
  const name = String(formData.get('name') ?? '').trim().slice(0, 200)
  const scopes = formData.getAll('scopes').map(String).filter((s): s is ApiKeyScope => (apiKeyScopeEnum.enumValues as string[]).includes(s))
  if (!name) return { success: false, error: 'Vul een naam in.' }
  if (scopes.length === 0) return { success: false, error: 'Kies minstens één scope.' }
  try {
    await db.update(apiKeys).set({ name, scopes }).where(eq(apiKeys.id, id))
    await logAuditEvent(session, 'api_key_updated', { entityType: 'api_key', entityId: id, metadata: { name, scopes } })
    revalidatePath('/admin/settings/api-keys')
    return { success: true, data: null }
  } catch (error) {
    console.error('[api-keys.update]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}
