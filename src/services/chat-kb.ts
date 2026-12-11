'use server'

/**
 * chat-kb.ts
 * WAT:    Server Actions voor de chat-widget kennisbank — alleen super_admin.
 */

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { requireAccess } from '@/lib/access'
import { logAuditEvent } from '@/lib/audit'
import { chatKbEntries } from '../../drizzle/schema'
import type { ServiceResult } from '@/lib/service-result'

export async function createChatKbEntry(formData: FormData): Promise<void> {
  const session = await requireAccess('integrations', 'edit')

  const topic = String(formData.get('topic') ?? '').trim()
  const content = String(formData.get('content') ?? '').trim()
  const audienceRaw = String(formData.get('audience') ?? 'public')
  const audience = audienceRaw === 'hr' || audienceRaw === 'both' ? audienceRaw : 'public'
  if (!topic || !content) return

  const [created] = await db
    .insert(chatKbEntries)
    .values({ topic, content, audience, createdBy: session.userId })
    .returning({ id: chatKbEntries.id })
  await logAuditEvent(session, 'chat_kb_entry_created', { entityType: 'chat_kb_entry', entityId: created.id, metadata: { topic, audience } })
  revalidatePath('/admin/settings/chat-kb')
}

export async function toggleChatKbEntryActive(id: string, active: boolean): Promise<void> {
  await requireAccess('integrations', 'edit')
  await db.update(chatKbEntries).set({ active }).where(eq(chatKbEntries.id, id))
  revalidatePath('/admin/settings/chat-kb')
}

export async function deleteChatKbEntry(id: string): Promise<void> {
  const session = await requireAccess('integrations', 'edit')
  await db.delete(chatKbEntries).where(eq(chatKbEntries.id, id))
  await logAuditEvent(session, 'chat_kb_entry_deleted', { entityType: 'chat_kb_entry', entityId: id })
  revalidatePath('/admin/settings/chat-kb')
}

type StarterEntry = { topic: string; content: string; audience: 'hr' | 'public'; refresh?: boolean }

/**
 * Startkennis voor de assistenten: het werkproces van de ATS (HR) en de basis voor bezoekers van de website.
 * `refresh`: een eerder geïmporteerd item met hetzelfde onderwerp wordt bijgewerkt (de oude tekst was onjuist).
 */
const STARTER_ENTRIES: StarterEntry[] = [
  {
    audience: 'hr',
    refresh: true,
    topic: 'HR-proces: van sollicitatie tot plaatsing',
    content:
      'Een sollicitatie doorloopt de statussen: Nieuw → In beoordeling → Shortlist → Interview → Aanbod → Onboarding → Actief geplaatst. ' +
      'Je kunt alleen één stap vooruit, of één stap terug met een verplichte reden. Een gesloten sollicitatie (Afgewezen of Ingetrokken) kun je heropenen naar de stap ' +
      'waarin hij werd gesloten, ook met een reden. Afwijzen en Ingetrokken kunnen vanuit elke open stap en vereisen een reden (maximaal 500 tekens). ' +
      'Elke wijziging komt in de statushistorie en het audit-log. Controleer zelf dat interview, medische keuring en contract zijn afgerond vóór je iemand op Onboarding of Actief zet.',
  },
  {
    audience: 'hr',
    topic: 'Ingetrokken of afgewezen?',
    content:
      'Afgewezen: Pansa of de klant wijst de kandidaat af. Ingetrokken: de kandidaat trekt zich zelf terug. Beide sluiten de sollicitatie en vragen een reden; ' +
      'ze tellen als aparte uitval. Wil de kandidaat later toch verder, gebruik dan Heropenen met een reden.',
  },
  {
    audience: 'hr',
    topic: 'Eigen vragen op de formulieren',
    content:
      'Onder Instellingen → Formulieren beheer je extra vragen op de sollicitatie (/apply, laatste stap) en de personeelsaanvraag (/request-staffing): ' +
      'type (tekst, keuzelijst, ja/nee, getal, datum), verplicht of niet, en volgorde. Verplicht wordt ook op de server afgedwongen. De antwoorden staan bij de sollicitatie ' +
      '(Aanvullende vragen) of bij de vacature-aanvraag. De standaardvelden zijn vast.',
  },
  {
    audience: 'hr',
    topic: 'Toegangsrechten per medewerker',
    content:
      'Een super admin stelt per onderdeel (Dashboard, Kandidaten, Sollicitaties, Marketing, Onboarding, Instellingen, Integraties enzovoort) in: geen, lezen of bewerken, ' +
      'eventueel met een periode van/tot. "Geen" wint altijd. Een verlopen regel valt terug op de rol. Gebruikersbeheer blijft alleen voor super admins. ' +
      'De rol marketing ziet standaard het dashboard (lezen), Marketing (bewerken) en de handleiding.',
  },
  {
    audience: 'hr',
    topic: 'Onboarding-stappen en interviewvragen beheren',
    content:
      'Onder Instellingen → Onboarding-stappen pas je de checklist aan: titel, uitleg en volgorde, stappen toevoegen of verwijderen. Een stap die al bij sollicitaties is gebruikt kan niet worden verwijderd. ' +
      'Interviewvragen beheer je onder Instellingen → Interviewvragen (bewerken, deactiveren of verwijderen). De 15 vaste vragen van het algemene gesprek horen te blijven.',
  },
  {
    audience: 'hr',
    topic: 'Vacature publiceren',
    content:
      'Een vacature is pas zichtbaar op /vacatures nadat je in Marketing het vinkje Gepubliceerd aanzet (met eigen tekst, foto en SEO). Zonder dat vinkje blijft de vacature intern, ook als de client hem heeft aangevraagd. ' +
      'Een einddatum of publicatiedatum werkt op Surinaamse tijd.',
  },
  {
    audience: 'hr',
    topic: 'Benodigde documenten van een kandidaat',
    content:
      'Bij het sollicitatieformulier (stap Documenten) kan de kandidaat uploaden: ID-kaart, diploma\'s, certificaten, CV en bewijs van goed ' +
      'gedrag (politie-uittreksel). Documenten staan privé opgeslagen en zijn alleen zichtbaar voor medewerkers via het dossier. Ontbreekt er ' +
      'een document, vraag de kandidaat dan om het aan te leveren voordat de sollicitatie verder gaat.',
  },
  {
    audience: 'hr',
    refresh: true,
    topic: 'Rollen en toegang in het systeem',
    content:
      'Rollen: super admin (alles, inclusief gebruikers, instellingen, integraties en AI-training), HR-medewerker en recruiter (kandidaten, sollicitaties, onboarding, contracten en export), ' +
      'marketing (vacatures en SEO), client (eigen portaal met aanvragen en gedeelde profielen) en kandidaat (alleen het eigen dossier). Daarbovenop kan een super admin per medewerker ' +
      'rechten per onderdeel instellen (zie "Toegangsrechten per medewerker"). Wie vragen heeft over toegang, verwijst naar een super admin.',
  },
  {
    audience: 'hr',
    topic: 'Digitaliseren van papieren sollicitatieformulieren',
    content:
      'Een papieren formulier kan via Digitaliseren (menu Werving & Selectie) worden gescand. De AI leest het formulier uit en vult de velden voor; ' +
      'de medewerker controleert de gegevens altijd zelf voordat het dossier wordt opgeslagen.',
  },
  {
    audience: 'public',
    topic: 'Solliciteren bij Pansa',
    content:
      'Je solliciteert via de pagina Registreren en solliciteren (/apply). Het formulier heeft meerdere stappen: persoonsgegevens, werkervaring, opleiding, documenten en op de laatste stap eventueel extra vragen. ' +
      'Vragen met een * zijn verplicht. Na het indienen krijg je een bevestiging per e-mail.',
  },
  {
    audience: 'public',
    topic: 'Vacatures',
    content:
      'Open vacatures staan op /vacatures. Alleen vacatures die Pansa bewust heeft gepubliceerd zijn zichtbaar. Zie je een functie niet, dan is die nu niet open; je kunt je dan toch registreren via /apply, zodat we je gegevens hebben.',
  },
  {
    audience: 'public',
    topic: 'Personeel aanvragen (bedrijven)',
    content:
      'Een bedrijf dat personeel zoekt, gebruikt Bedrijf registreren en personeel aanvragen (/request-staffing). Het formulier kan extra vragen bevatten; verplichte vragen zijn gemarkeerd. ' +
      'Pansa neemt daarna contact op. Een aanvraag geeft geen toegang tot bestaande klantgegevens.',
  },
  {
    audience: 'public',
    topic: 'Een sollicitatie intrekken',
    content:
      'Wil je niet meer solliciteren? Neem contact op met Pansa. De sollicitatie krijgt dan de status Ingetrokken, met een reden. Wil je later toch weer verder, dan kan Pansa de sollicitatie heropenen.',
  },
  {
    audience: 'public',
    topic: 'Welke documenten heb ik nodig?',
    content:
      'ID-kaart, diploma\'s en cijferlijsten, certificaten, een CV (optioneel) en een bewijs van goed gedrag (politie-uittreksel). Documenten zijn alleen zichtbaar voor medewerkers van Pansa.',
  },
]

/** Voegt ontbrekende startkennis toe (HR en website) en werkt gemarkeerde items met een onjuiste oude tekst bij. */
export async function importHrStarterKnowledge(): Promise<void> {
  const session = await requireAccess('integrations', 'edit')
  const existing = await db.select({ id: chatKbEntries.id, topic: chatKbEntries.topic }).from(chatKbEntries)
  const byTopic = new Map(existing.map((e) => [e.topic, e.id]))
  const toAdd = STARTER_ENTRIES.filter((e) => !byTopic.has(e.topic))
  const toRefresh = STARTER_ENTRIES.filter((e) => e.refresh && byTopic.has(e.topic))
  if (toAdd.length > 0) {
    await db.insert(chatKbEntries).values(toAdd.map((e) => ({ topic: e.topic, content: e.content, audience: e.audience, createdBy: session.userId })))
  }
  for (const e of toRefresh) {
    await db.update(chatKbEntries).set({ content: e.content }).where(eq(chatKbEntries.id, byTopic.get(e.topic)!))
  }
  if (toAdd.length === 0 && toRefresh.length === 0) return
  await logAuditEvent(session, 'chat_kb_starter_imported', { entityType: 'chat_kb_entry', metadata: { added: toAdd.length, refreshed: toRefresh.length } })
  revalidatePath('/admin/settings/chat-kb')
}

/** Onderwerp, tekst, doelgroep en status van een kennisbank-item wijzigen. */
export async function updateChatKbEntry(id: string, formData: FormData): Promise<ServiceResult<null>> {
  const session = await requireAccess('integrations', 'edit')
  const topic = String(formData.get('topic') ?? '').trim().slice(0, 200)
  const content = String(formData.get('content') ?? '').trim().slice(0, 8000)
  const audienceRaw = String(formData.get('audience') ?? 'public')
  const audience = audienceRaw === 'hr' || audienceRaw === 'both' ? audienceRaw : 'public'
  if (!topic || !content) return { success: false, error: 'Onderwerp en tekst zijn verplicht.' }
  try {
    await db.update(chatKbEntries).set({ topic, content, audience, active: formData.get('active') === 'on' }).where(eq(chatKbEntries.id, id))
    await logAuditEvent(session, 'chat_kb_entry_updated', { entityType: 'chat_kb_entry', entityId: id, metadata: { topic, audience } })
    revalidatePath('/admin/settings/chat-kb')
    return { success: true, data: null }
  } catch (error) {
    console.error('[chat-kb.update]', error)
    return { success: false, error: 'Opslaan is niet gelukt.' }
  }
}
