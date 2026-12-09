import 'server-only'

/**
 * portal-lang.ts
 * WAT:    Bepaalt de taal van de klantzone: toegestane talen per client (HR vinkt ze aan bij het delen),
 *         de keuze van de bezoeker (cookie) en anders de standaardtaal.
 * WAAROM: Werkt ook als migratie 0018 nog niet op de database staat (dan Nederlands + Engels, standaard Nederlands).
 */

import { cache } from 'react'
import { cookies } from 'next/headers'
import { eq } from 'drizzle-orm'
import { db, DB_MODE } from '@/lib/db'
import { clientPortalSettings } from '../../drizzle/schema'
import { isPortalLang, PORTAL_LANGS, type PortalLang } from '@/lib/portal-i18n'

export const PORTAL_LANG_COOKIE = 'portal-lang'

export interface ClientLanguageSettings {
  languages: PortalLang[]
  defaultLanguage: PortalLang
}

const DEFAULTS: ClientLanguageSettings = { languages: [...PORTAL_LANGS], defaultLanguage: 'nl' }

export async function getClientLanguageSettings(clientId: string): Promise<ClientLanguageSettings> {
  if (DB_MODE === 'demo') return DEFAULTS
  try {
    const [row] = await db.select().from(clientPortalSettings).where(eq(clientPortalSettings.clientId, clientId))
    if (!row) return DEFAULTS
    const languages = row.languages.filter(isPortalLang)
    if (languages.length === 0) return DEFAULTS
    return { languages, defaultLanguage: isPortalLang(row.defaultLanguage) && languages.includes(row.defaultLanguage) ? row.defaultLanguage : languages[0] }
  } catch {
    return DEFAULTS
  }
}

/** Taal en toegestane talen voor deze client in deze request (gecachet per request). */
export const getClientLang = cache(async (clientId: string): Promise<{ lang: PortalLang; languages: PortalLang[] }> => {
  const settings = await getClientLanguageSettings(clientId)
  const chosen = (await cookies()).get(PORTAL_LANG_COOKIE)?.value
  const lang = isPortalLang(chosen) && settings.languages.includes(chosen) ? chosen : settings.defaultLanguage
  return { lang, languages: settings.languages }
})
