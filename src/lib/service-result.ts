/**
 * service-result.ts
 * WAT:    Gedeeld resultaattype voor Server Actions — succes met data, of een foutmelding.
 */

export type ServiceResult<T> = { success: true; data: T } | { success: false; error: string; code?: string }

/** `code` van een mislukte submitApplication wanneer dezelfde persoon al een lopende sollicitatie voor deze functie heeft. */
export const DUPLICATE_APPLICATION = 'duplicate_application'

/** `code` van een mislukte submitApplication wanneer de antwoorden op de eigen formuliervragen niet kloppen. */
export const INVALID_ANSWERS = 'invalid_answers'
