'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { isPortalLang, type PortalLang } from '@/lib/portal-i18n'
import { PORTAL_LANG_COOKIE } from '@/lib/portal-lang'

/** Bewaart de taalkeuze van de bezoeker. De toegestane talen per client worden bij het lezen gecontroleerd. */
export async function setPortalLanguage(lang: PortalLang): Promise<void> {
  if (!isPortalLang(lang)) return
  ;(await cookies()).set(PORTAL_LANG_COOKIE, lang, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
  revalidatePath('/client', 'layout')
}
