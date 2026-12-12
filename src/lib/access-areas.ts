/**
 * access-areas.ts
 * WAT:    Onderdelen van de beheeromgeving waarvoor toegang per medewerker instelbaar is, de niveaus
 *         (geen / lezen / bewerken) en de standaardrechten per rol. Zonder server-afhankelijkheden,
 *         dus ook bruikbaar in client components.
 * WAAROM: Eén bron voor menu, paginabeveiliging, acties en het beheerscherm.
 */

export const ACCESS_LEVELS = ['none', 'read', 'edit'] as const
export type AccessLevel = (typeof ACCESS_LEVELS)[number]

export const LEVEL_LABELS: Record<AccessLevel, string> = { none: 'Geen toegang', read: 'Lezen', edit: 'Bewerken' }

export const LEVEL_RANK: Record<AccessLevel, number> = { none: 0, read: 1, edit: 2 }

export interface AreaDef {
  key: string
  label: string
  group: string
}

export const AREAS = [
  { key: 'dashboard', label: 'Dashboard', group: 'Overzicht' },
  { key: 'reports', label: 'Rapportages', group: 'Overzicht' },
  { key: 'candidates', label: 'Kandidaten', group: 'CRM' },
  { key: 'clients', label: 'Clienten', group: 'CRM' },
  { key: 'suppliers', label: 'Leveranciers/relaties', group: 'CRM' },
  { key: 'agreements', label: 'Overeenkomsten', group: 'CRM' },
  { key: 'validity', label: 'Geldigheid', group: 'CRM' },
  { key: 'applications', label: 'Sollicitaties', group: 'Werving & selectie' },
  { key: 'digitize', label: 'Digitaliseren', group: 'Werving & selectie' },
  { key: 'clientzone', label: 'Clientzone (aanvragen, gedeelde profielen)', group: 'Clientzone' },
  { key: 'marketing', label: 'Marketing (vacatures & SEO)', group: 'Marketing' },
  { key: 'onboarding', label: 'Onboarding', group: 'Onboarding & training' },
  { key: 'contracts', label: 'Contracten & badges', group: 'Onboarding & training' },
  { key: 'trainings', label: 'Trainingen', group: 'Onboarding & training' },
  { key: 'export', label: 'Export (payroll en algemeen)', group: 'Export & import' },
  { key: 'import', label: 'Import', group: 'Export & import' },
  { key: 'settings', label: 'Instellingen (categorieën, vragen, audit-log, systeem)', group: 'Beheer' },
  { key: 'integrations', label: 'Integraties (embed, API, webhooks, AI, e-mail)', group: 'Beheer' },
  { key: 'help', label: 'Handleiding & werkwijze', group: 'Beheer' },
] as const satisfies readonly AreaDef[]

export type AreaKey = (typeof AREAS)[number]['key']

export const AREA_KEYS = AREAS.map((a) => a.key) as AreaKey[]

export function isAreaKey(value: string): value is AreaKey {
  return (AREA_KEYS as string[]).includes(value)
}

const ALL_EDIT = Object.fromEntries(AREA_KEYS.map((k) => [k, 'edit'])) as Record<AreaKey, AccessLevel>
const NO_ADMIN_SETTINGS: Record<AreaKey, AccessLevel> = { ...ALL_EDIT, settings: 'none', integrations: 'none' }

/** Standaardrechten per staffrol, zolang er geen geldige regel voor een onderdeel is. */
export const ROLE_DEFAULTS: Record<string, Record<AreaKey, AccessLevel>> = {
  super_admin: ALL_EDIT,
  hr_staff: NO_ADMIN_SETTINGS,
  // Recruiter: werving en selectie. Geen contracten/payroll, export, import, beheer of marketing; wie meer nodig
  // heeft, krijgt dat via de regels per medewerker.
  recruiter: {
    ...(Object.fromEntries(AREA_KEYS.map((k) => [k, 'none'])) as Record<AreaKey, AccessLevel>),
    dashboard: 'read',
    reports: 'read',
    candidates: 'edit',
    clients: 'read',
    validity: 'read',
    applications: 'edit',
    digitize: 'edit',
    clientzone: 'read',
    onboarding: 'edit',
    trainings: 'read',
    help: 'read',
  },
  marketing: {
    ...(Object.fromEntries(AREA_KEYS.map((k) => [k, 'none'])) as Record<AreaKey, AccessLevel>),
    dashboard: 'read',
    marketing: 'edit',
    help: 'read',
  },
}

export function roleDefault(role: string, area: AreaKey): AccessLevel {
  return ROLE_DEFAULTS[role]?.[area] ?? 'none'
}

export interface AccessRuleLike {
  area: string
  level: string
  validFrom: Date | null
  validUntil: Date | null
}

export function ruleIsActive(rule: Pick<AccessRuleLike, 'validFrom' | 'validUntil'>, now: Date): boolean {
  return (!rule.validFrom || rule.validFrom <= now) && (!rule.validUntil || rule.validUntil >= now)
}

/**
 * Berekent het geldende niveau per onderdeel. Geldt er nu minstens één regel voor het onderdeel, dan telt
 * alleen het resultaat van die regels: "geen" wint, anders het hoogste niveau. Anders geldt het rol-standaard.
 * Super admins zijn niet te beperken.
 */
export function computeAccess(role: string, rules: AccessRuleLike[], now = new Date()): Record<AreaKey, AccessLevel> {
  const result = {} as Record<AreaKey, AccessLevel>
  for (const area of AREA_KEYS) {
    if (role === 'super_admin') {
      result[area] = 'edit'
      continue
    }
    const active = rules.filter((r) => r.area === area && ruleIsActive(r, now))
    if (active.length === 0) {
      result[area] = roleDefault(role, area)
    } else if (active.some((r) => r.level === 'none')) {
      result[area] = 'none'
    } else {
      result[area] = active.some((r) => r.level === 'edit') ? 'edit' : 'read'
    }
  }
  return result
}

export function atLeast(have: AccessLevel | undefined, need: AccessLevel): boolean {
  return LEVEL_RANK[have ?? 'none'] >= LEVEL_RANK[need]
}
