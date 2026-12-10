/**
 * nav.ts
 * WAT:    Navigatiestructuur voor de drie shells (admin-sidebar, client-topbar, candidate-topbar).
 */

import type { LucideIcon } from 'lucide-react'
import {
  Banknote,
  CalendarClock,
  ScrollText,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardList,
  Code2,
  Download,
  Upload,
  FileOutput,
  FileSignature,
  GraduationCap,
  Handshake,
  Activity,
  History,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  FormInput,
  ListChecks,
  Mail,
  MessageCircleQuestion,
  MessagesSquare,
  Plug,
  ScanLine,
  Settings,
  Share2,
  Tags,
  Truck,
  UserCheck,
  UserSearch,
  Users,
  Webhook,
  Workflow,
} from 'lucide-react'

import type { AccessLevel, AreaKey } from '@/lib/access-areas'

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
}

export interface NavGroup {
  label?: string
  /** Icoon naast de groepskop in de sidebar. */
  icon?: LucideIcon
  items: NavItem[]
  /** Alleen tonen als de sessie-rol in deze lijst zit; ontbreekt = voor alle staff-rollen. */
  roles?: string[]
}

export const ADMIN_NAV: NavGroup[] = [
  {
    items: [
      { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Rapportages', href: '/admin/reports', icon: BarChart3 },
    ],
  },
  {
    label: 'CRM',
    icon: Handshake,
    items: [
      { label: 'Kandidaten', href: '/admin/candidates', icon: Users },
      { label: 'Clienten', href: '/admin/clients', icon: Building2 },
      { label: 'Leverancier/Relatie', href: '/admin/suppliers', icon: Truck },
      { label: 'Overeenkomsten', href: '/admin/agreements', icon: ScrollText },
      { label: 'Geldigheid', href: '/admin/validity', icon: CalendarClock },
    ],
  },
  {
    label: 'Werving & Selectie',
    icon: UserSearch,
    items: [
      { label: 'Sollicitaties', href: '/admin/applications', icon: ClipboardList },
      { label: 'Digitaliseren', href: '/admin/digitize', icon: ScanLine },
    ],
  },
  {
    label: 'Clientzone',
    icon: Briefcase,
    items: [
      { label: 'Vacature-aanvragen', href: '/admin/client-requests', icon: Inbox },
      { label: 'Gedeelde profielen', href: '/admin/client-shares', icon: Share2 },
    ],
  },
  {
    label: 'Marketing',
    icon: Megaphone,
    items: [{ label: 'Vacatures & SEO', href: '/admin/marketing', icon: Megaphone }],
  },
  {
    label: 'Onboarding & Training',
    icon: UserCheck,
    items: [
      { label: 'Onboarding', href: '/admin/onboarding', icon: ListChecks },
      { label: 'Contracten & badges', href: '/admin/contracts', icon: FileSignature },
      { label: 'Trainingen', href: '/admin/trainings', icon: GraduationCap },
    ],
  },
  {
    label: 'Export & import',
    icon: FileOutput,
    items: [
      { label: 'Payroll export', href: '/admin/export/payroll', icon: Banknote },
      { label: 'Algemene export', href: '/admin/export', icon: Download },
      { label: 'Import data', href: '/admin/import', icon: Upload },
    ],
  },
  {
    label: 'Instellingen',
    icon: Settings,
    roles: ['super_admin'],
    items: [
      { label: 'Functiecategorieën', href: '/admin/settings/job-categories', icon: Tags },
      { label: 'Interviewvragen', href: '/admin/settings/interview-questions', icon: MessageCircleQuestion },
      { label: 'Formulieren', href: '/admin/settings/forms', icon: FormInput },
      { label: 'Onboarding-stappen', href: '/admin/settings/onboarding-steps', icon: ListChecks },
      { label: 'Gebruikers & rollen', href: '/admin/settings/users', icon: Users },
      { label: 'Audit-log', href: '/admin/settings/audit-log', icon: History },
      { label: 'Systeemstatus', href: '/admin/settings/system', icon: Activity },
      { label: 'Handleiding', href: '/admin/settings/handleiding', icon: BookOpen },
      { label: 'Werkwijze', href: '/admin/werkwijze', icon: Workflow },
    ],
  },
  {
    label: 'Integraties',
    icon: Plug,
    roles: ['super_admin'],
    items: [
      { label: 'Formulier embedden', href: '/admin/settings/embed', icon: Code2 },
      { label: 'API-sleutels', href: '/admin/settings/api-keys', icon: KeyRound },
      { label: 'Webhooks', href: '/admin/settings/webhooks', icon: Webhook },
      { label: 'AI-training', href: '/admin/settings/chat-kb', icon: MessagesSquare },
      { label: 'E-mail', href: '/admin/settings/mail', icon: Mail },
    ],
  },
]

/** Iconsleutels voor de mobiele onderbalk (client component kan geen icoon-functies als props ontvangen). */
export type TabIcon = 'home' | 'jobs' | 'applications' | 'profile' | 'dashboard' | 'candidates' | 'more'

export interface PortalTab {
  label: string
  href: string
  icon: TabIcon
  /** Vereist een ingelogde sessie; anders verwijst de tab naar de loginpagina van het portaal. */
  protected: boolean
}

export const CANDIDATE_TABS: PortalTab[] = [
  { label: 'Home', href: '/candidate/home', icon: 'home', protected: true },
  { label: 'Vacatures', href: '/vacatures', icon: 'jobs', protected: false },
  { label: 'Sollicitaties', href: '/candidate/dashboard', icon: 'applications', protected: true },
  { label: 'Profiel', href: '/candidate/profile', icon: 'profile', protected: true },
]

export const CLIENT_TABS: PortalTab[] = [
  { label: 'Dashboard', href: '/client/dashboard', icon: 'dashboard', protected: true },
  { label: 'Vacatures', href: '/client/requests', icon: 'jobs', protected: true },
  { label: 'Kandidaten', href: '/client/candidates', icon: 'candidates', protected: true },
  { label: 'Meer', href: '/client/more', icon: 'more', protected: true },
]

/** Onderdeel (toegangsgebied) per menu-item; `null` = alleen super_admin (gebruikersbeheer). */
const NAV_AREA: [string, AreaKey | null][] = [
  ['/admin/dashboard', 'dashboard'],
  ['/admin/reports', 'reports'],
  ['/admin/candidates', 'candidates'],
  ['/admin/clients', 'clients'],
  ['/admin/suppliers', 'suppliers'],
  ['/admin/agreements', 'agreements'],
  ['/admin/validity', 'validity'],
  ['/admin/applications', 'applications'],
  ['/admin/digitize', 'digitize'],
  ['/admin/client-requests', 'clientzone'],
  ['/admin/client-shares', 'clientzone'],
  ['/admin/marketing', 'marketing'],
  ['/admin/onboarding', 'onboarding'],
  ['/admin/contracts', 'contracts'],
  ['/admin/trainings', 'trainings'],
  ['/admin/export', 'export'],
  ['/admin/import', 'import'],
  ['/admin/settings/users', null],
  ['/admin/settings/handleiding', 'help'],
  ['/admin/werkwijze', 'help'],
  ['/admin/settings/embed', 'integrations'],
  ['/admin/settings/api-keys', 'integrations'],
  ['/admin/settings/webhooks', 'integrations'],
  ['/admin/settings/chat-kb', 'integrations'],
  ['/admin/settings/mail', 'integrations'],
  ['/admin/settings', 'settings'],
]

export function navAreaFor(href: string): AreaKey | null {
  return NAV_AREA.find(([prefix]) => href === prefix || href.startsWith(prefix + '/'))?.[1] ?? null
}

/** Menu voor deze medewerker: alleen onderdelen met minstens leestoegang; gebruikersbeheer alleen voor super_admin. */
export function visibleAdminNav(access: Partial<Record<AreaKey, AccessLevel>>, role: string): NavGroup[] {
  return ADMIN_NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      const area = navAreaFor(item.href)
      if (area === null) return role === 'super_admin'
      return (access[area] ?? 'none') !== 'none'
    }),
  })).filter((group) => group.items.length > 0)
}
