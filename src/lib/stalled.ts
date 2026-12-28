/**
 * stalled.ts
 * WAT:    Drempels voor "staat stil": hoe lang een sollicitatie in dezelfde fase of een clientaanvraag
 *         onbehandeld mag blijven voordat de app dit meldt. Zuivere regels, ook bruikbaar in UI.
 */

/** Sollicitatie: aandacht na zoveel dagen zonder statuswijziging, "lang" na het tweede getal. */
export const STALLED_DAYS = 14
export const LONG_STALLED_DAYS = 30

/** Clientaanvraag op "Verstuurd": aandacht na zoveel dagen, "lang" na het tweede getal. */
export const REQUEST_WARN_DAYS = 7
export const REQUEST_LONG_DAYS = 30

export type AgeLevel = 'ok' | 'warn' | 'long'

export function ageLevel(days: number, warnAfter: number, longAfter: number): AgeLevel {
  if (days > longAfter) return 'long'
  if (days > warnAfter) return 'warn'
  return 'ok'
}

export function daysSince(date: Date | string, now = Date.now()): number {
  return Math.max(0, Math.floor((now - new Date(date).getTime()) / 86_400_000))
}
