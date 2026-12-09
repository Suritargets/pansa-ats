/**
 * tours.ts
 * WAT:    Stappen van de rondleiding per omgeving (beheer, kandidatenportaal, klantportaal).
 * WAAROM: Doelen verwijzen naar `data-tour`-attributen in de shells; een lijst selectors = eerste zichtbare telt
 *         (desktop- en mobiele navigatie hebben ieder een eigen element). Geen doel = gecentreerde kaart.
 */

export interface TourStep {
  title: string
  body: string
  /** Waarden van data-tour; eerste zichtbare element wordt uitgelicht. */
  target?: string[]
}

export type TourId = 'admin' | 'candidate' | 'client'

export interface TourLabels {
  next: string
  back: string
  skip: string
  done: string
  help: string
  step: (n: number, total: number) => string
}

export const TOUR_LABELS: Record<'nl' | 'en', TourLabels> = {
  nl: { next: 'Volgende', back: 'Vorige', skip: 'Overslaan', done: 'Klaar', help: 'Rondleiding', step: (n, t) => `Stap ${n} van ${t}` },
  en: { next: 'Next', back: 'Back', skip: 'Skip', done: 'Done', help: 'Tour', step: (n, t) => `Step ${n} of ${t}` },
}

const ADMIN: TourStep[] = [
  {
    title: 'Welkom bij Pansa ATS',
    body: 'In een paar stappen laten we zien waar je alles vindt. Je kunt de rondleiding altijd opnieuw starten met de knop rechtsboven.',
  },
  {
    title: 'Navigatie',
    body: 'Het menu links is gegroepeerd: kandidaten, sollicitaties, vacatures, klanten, marketing en instellingen. Klik op een groep om die open of dicht te klappen.',
    target: ['admin-sidebar', 'admin-menu'],
  },
  {
    title: 'Snel zoeken',
    body: 'Zoek kandidaten, klanten en pagina’s in één keer. Handig als je weet wat je zoekt: typ een naam en spring er direct naartoe.',
    target: ['admin-search'],
  },
  {
    title: 'Meldingen',
    body: 'Hier zie je wat aandacht nodig heeft: nieuwe sollicitaties, aanvragen van klanten en lopende taken.',
    target: ['admin-notifications'],
  },
  {
    title: 'Je account',
    body: 'Hier open je je eigen accountgegevens en wijzig je je wachtwoord. Uitloggen doe je met de knop daarnaast.',
    target: ['admin-account'],
  },
  {
    title: 'Klaar om te beginnen',
    body: 'Start op het dashboard voor een overzicht van de pijplijn. Kom je er niet uit? Klik op de rondleidingknop om dit opnieuw te bekijken.',
  },
]

const CANDIDATE: TourStep[] = [
  {
    title: 'Welkom bij je kandidatenportaal',
    body: 'Hier volg je je sollicitaties, houd je je gegevens bij en zie je welke vacatures er zijn. Een korte rondleiding helpt je op weg.',
  },
  {
    title: 'Menu',
    body: 'Via het menu ga je naar je overzicht, vacatures en profiel. Je profiel hoort compleet en actueel te zijn, dat vergroot je kans.',
    target: ['portal-nav', 'portal-bottom-nav'],
  },
  {
    title: 'Assistent',
    body: 'Heb je een vraag over je sollicitatie, documenten of het proces? Stel hem aan de assistent, die staat altijd klaar.',
    target: ['portal-chat'],
  },
  {
    title: 'Je account',
    body: 'Hier zie je met welk account je bent ingelogd en kun je uitloggen.',
    target: ['portal-account', 'portal-account-mobile'],
  },
  {
    title: 'Succes!',
    body: 'Kom je er niet uit? Klik op de rondleidingknop rechtsboven om dit nogmaals te bekijken.',
  },
]

const CLIENT_NL: TourStep[] = [
  {
    title: 'Welkom in het klantportaal',
    body: 'Hier volgt u uw aanvragen, bekijkt u voorgestelde kandidaten en geeft u feedback. Een korte rondleiding helpt u op weg.',
  },
  {
    title: 'Menu',
    body: 'Via het menu gaat u naar uw overzicht, vacatures, kandidaten en overige instellingen.',
    target: ['portal-nav', 'portal-bottom-nav'],
  },
  {
    title: 'Assistent',
    body: 'Vragen over een aanvraag of het proces? Stel ze aan de assistent, die altijd klaarstaat.',
    target: ['portal-chat'],
  },
  {
    title: 'Taal en account',
    body: 'Hier wisselt u van taal (indien beschikbaar) en logt u uit.',
    target: ['portal-account', 'portal-account-mobile'],
  },
  {
    title: 'Veel succes',
    body: 'Met de rondleidingknop rechtsboven bekijkt u dit op elk moment opnieuw.',
  },
]

const CLIENT_EN: TourStep[] = [
  {
    title: 'Welcome to the client portal',
    body: 'Follow your requests here, review proposed candidates and give feedback. A short tour will get you started.',
  },
  {
    title: 'Menu',
    body: 'Use the menu to reach your overview, vacancies, candidates and other settings.',
    target: ['portal-nav', 'portal-bottom-nav'],
  },
  {
    title: 'Assistant',
    body: 'Questions about a request or the process? Ask the assistant, always available.',
    target: ['portal-chat'],
  },
  {
    title: 'Language and account',
    body: 'Switch language (when available) and sign out here.',
    target: ['portal-account', 'portal-account-mobile'],
  },
  {
    title: 'Good luck',
    body: 'Use the tour button in the top right corner to watch this again at any time.',
  },
]

export function tourSteps(id: TourId, lang: 'nl' | 'en' = 'nl'): TourStep[] {
  if (id === 'admin') return ADMIN
  if (id === 'candidate') return CANDIDATE
  return lang === 'en' ? CLIENT_EN : CLIENT_NL
}
