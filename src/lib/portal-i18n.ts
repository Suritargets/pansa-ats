/**
 * portal-i18n.ts
 * WAT:    Teksten van de klantzone in Nederlands en Engels, plus hulpjes voor datums en statussen.
 * WAAROM: Eén bestand zonder server-only imports, zodat pagina's (server) én formulieren (client) het kunnen gebruiken.
 *         Inhoud die HR of de kandidaat zelf invult (vaardigheden, werkgevers, functienamen) wordt niet vertaald.
 */

import { format } from 'date-fns'
import { enGB, nl } from 'date-fns/locale'

export type PortalLang = 'nl' | 'en'
export const PORTAL_LANGS: PortalLang[] = ['nl', 'en']
export const PORTAL_LANG_LABELS: Record<PortalLang, string> = { nl: 'Nederlands', en: 'English' }

export function isPortalLang(v: unknown): v is PortalLang {
  return v === 'nl' || v === 'en'
}

const nlText = {
  // Schil
  roleLabel: 'Klantportaal',
  logout: 'Uitloggen',
  login: 'Inloggen',
  language: 'Taal',
  tabDashboard: 'Dashboard',
  tabVacancies: 'Vacatures',
  tabCandidates: 'Kandidaten',
  tabMore: 'Meer',
  // Statussen sollicitatie
  appStatus: {
    new: 'Nieuw',
    in_review: 'In beoordeling',
    shortlisted: 'Shortlist',
    interview: 'Gesprek',
    offer: 'Aanbod',
    onboarding: 'Onboarding',
    active: 'Actief geplaatst',
    rejected: 'Afgewezen',
    withdrawn: 'Ingetrokken',
  },
  // Statussen aanvraag
  reqStatus: { submitted: 'Verstuurd', reviewing: 'In behandeling', approved: 'Goedgekeurd', fulfilled: 'Vervuld', rejected: 'Afgewezen' },
  // Dashboard
  dashTitle: 'Bedrijvendashboard',
  dashSubtitle: 'Beheer vacatures, kandidaten en plaatsingen.',
  clientPortal: 'Klantportaal',
  statShared: 'Gedeelde profielen',
  statPlaced: 'Actief geplaatst',
  statOpen: 'Open aanvragen',
  statOnboarding: 'In onboarding',
  recentApplications: 'Recente sollicitaties',
  seeAll: 'Bekijk alle',
  noSharedYet: 'Nog geen profielen met u gedeeld. Zodra HR kandidaten voor uw aanvraag heeft, verschijnen ze hier.',
  sharedOn: (d: string) => `gedeeld ${d}`,
  sharedOnCap: (d: string) => `Gedeeld ${d}`,
  // Kandidaten
  candidates: 'Kandidaten',
  all: (n: number) => `Alle (${n})`,
  filterShortlist: 'Shortlist',
  filterInterview: 'Gesprek',
  filterPlaced: 'Geplaatst',
  noneShared: 'Nog geen profielen met u gedeeld.',
  noneInGroup: 'Geen kandidaten in deze groep.',
  // Aanvragen
  vacancies: 'Vacatures',
  newRequest: 'Nieuwe aanvraag',
  requestSent: 'Aanvraag verstuurd — Pansa HR neemt hem in behandeling.',
  myRequests: (n: number) => `Mijn aanvragen (${n})`,
  noRequests: 'Nog geen aanvragen.',
  unknownRole: 'Onbekende functie',
  // Meer
  companyProfile: 'Bedrijfsprofiel',
  sectorMissing: 'Sector niet ingevuld',
  statActiveRequests: 'Actieve aanvragen',
  statPlacedShort: 'Geplaatst',
  recentVacancies: 'Recente vacatures',
  noRequestsPlace: 'Nog geen aanvragen. Plaats uw eerste aanvraag onder Vacatures.',
  contactHr: 'Contact Pansa HR',
  // Kandidaatprofiel
  candidateProfile: 'Kandidaat profiel',
  tabOverview: 'Overzicht',
  tabCv: 'CV',
  tabFeedback: 'Feedback',
  experience: 'Werkervaring',
  years: (n: number) => `${n} jaar`,
  education: 'Opleiding',
  location: 'Locatie',
  available: 'Beschikbaar',
  immediately: 'Per direct',
  skills: 'Vaardigheden',
  noSkills: 'Nog geen vaardigheden vastgelegd.',
  contactHrCta: 'Contact opnemen met Pansa HR',
  contactSubject: (name: string, position: string) => `Kandidaat ${name} (${position})`,
  noWorkHistory: 'Geen werkervaring vastgelegd.',
  completed: 'afgerond',
  notCompleted: 'niet afgerond',
  languagesLabel: 'Talen',
  competencies: 'Persoonlijke competenties',
  yourFeedback: 'Uw feedback',
  feedbackHint: (d: string) => `Gedeeld op ${d}. Pansa HR ziet uw feedback direct.`,
  feedbackPlaceholder: 'Uw feedback over deze kandidaat...',
  feedbackSave: 'Feedback opslaan',
  busy: 'Bezig...',
  // Formulier aanvraag
  formSent: 'Aanvraag verstuurd.',
  fFunction: 'Functie',
  fPickFunction: 'Kies een functie...',
  fReference: 'Req# / RFP-ID#',
  fReferencePh: 'Referentienummer van jullie aanvraag (optioneel)',
  fQuantity: 'Aantal medewerkers',
  fNotes: 'Toelichting',
  fNotesPh: 'Projectlocatie, gewenste startdatum...',
  fScope: 'Functie-eisen per categorie',
  fAddReq: 'Eis toevoegen',
  fScopeHint: 'Geef per categorie aan wat de kandidaat moet beheersen (optioneel).',
  fReqPh: 'Vereiste kennis/vaardigheid...',
  fSubmit: 'Aanvraag versturen',
}

type Dict = typeof nlText

const enText: Dict = {
  roleLabel: 'Client portal',
  logout: 'Log out',
  login: 'Log in',
  language: 'Language',
  tabDashboard: 'Dashboard',
  tabVacancies: 'Vacancies',
  tabCandidates: 'Candidates',
  tabMore: 'More',
  appStatus: {
    new: 'New',
    in_review: 'Under review',
    shortlisted: 'Shortlisted',
    interview: 'Interview',
    offer: 'Offer',
    onboarding: 'Onboarding',
    active: 'Placed',
    rejected: 'Rejected',
    withdrawn: 'Withdrawn',
  },
  reqStatus: { submitted: 'Submitted', reviewing: 'In progress', approved: 'Approved', fulfilled: 'Fulfilled', rejected: 'Rejected' },
  dashTitle: 'Company dashboard',
  dashSubtitle: 'Manage vacancies, candidates and placements.',
  clientPortal: 'Client portal',
  statShared: 'Shared profiles',
  statPlaced: 'Currently placed',
  statOpen: 'Open requests',
  statOnboarding: 'In onboarding',
  recentApplications: 'Recent applications',
  seeAll: 'View all',
  noSharedYet: 'No profiles have been shared with you yet. As soon as HR has candidates for your request, they will appear here.',
  sharedOn: (d) => `shared ${d}`,
  sharedOnCap: (d) => `Shared ${d}`,
  candidates: 'Candidates',
  all: (n) => `All (${n})`,
  filterShortlist: 'Shortlist',
  filterInterview: 'Interview',
  filterPlaced: 'Placed',
  noneShared: 'No profiles have been shared with you yet.',
  noneInGroup: 'No candidates in this group.',
  vacancies: 'Vacancies',
  newRequest: 'New request',
  requestSent: 'Request sent — Pansa HR will pick it up.',
  myRequests: (n) => `My requests (${n})`,
  noRequests: 'No requests yet.',
  unknownRole: 'Unknown position',
  companyProfile: 'Company profile',
  sectorMissing: 'Sector not filled in',
  statActiveRequests: 'Active requests',
  statPlacedShort: 'Placed',
  recentVacancies: 'Recent vacancies',
  noRequestsPlace: 'No requests yet. Place your first request under Vacancies.',
  contactHr: 'Contact Pansa HR',
  candidateProfile: 'Candidate profile',
  tabOverview: 'Overview',
  tabCv: 'CV',
  tabFeedback: 'Feedback',
  experience: 'Work experience',
  years: (n) => `${n} ${n === 1 ? 'year' : 'years'}`,
  education: 'Education',
  location: 'Location',
  available: 'Available',
  immediately: 'Immediately',
  skills: 'Skills',
  noSkills: 'No skills recorded yet.',
  contactHrCta: 'Contact Pansa HR',
  contactSubject: (name, position) => `Candidate ${name} (${position})`,
  noWorkHistory: 'No work experience recorded.',
  completed: 'completed',
  notCompleted: 'not completed',
  languagesLabel: 'Languages',
  competencies: 'Personal competencies',
  yourFeedback: 'Your feedback',
  feedbackHint: (d) => `Shared on ${d}. Pansa HR sees your feedback right away.`,
  feedbackPlaceholder: 'Your feedback on this candidate...',
  feedbackSave: 'Save feedback',
  busy: 'Working...',
  formSent: 'Request sent.',
  fFunction: 'Position',
  fPickFunction: 'Choose a position...',
  fReference: 'Req# / RFP-ID#',
  fReferencePh: 'Reference number of your request (optional)',
  fQuantity: 'Number of employees',
  fNotes: 'Notes',
  fNotesPh: 'Project location, desired start date...',
  fScope: 'Job requirements per category',
  fAddReq: 'Add requirement',
  fScopeHint: 'Indicate per category what the candidate must master (optional).',
  fReqPh: 'Required knowledge/skill...',
  fSubmit: 'Submit request',
}

const DICTS: Record<PortalLang, Dict> = { nl: nlText, en: enText }

export function portalT(lang: PortalLang): Dict {
  return DICTS[lang]
}

export function formatPortalDate(value: string | Date | null | undefined, lang: PortalLang): string {
  if (!value) return '—'
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return '—'
  return format(date, 'd MMM yyyy', { locale: lang === 'en' ? enGB : nl })
}
