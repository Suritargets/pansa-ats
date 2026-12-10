/**
 * werkwijze-defaults.ts
 * WAT:    Standaardinhoud van de drie tabellen op de Werkwijze-pagina. Zolang een tabel niet is aangepast, toont de pagina deze tekst;
 *         bij de eerste wijziging worden de rijen naar de database gekopieerd (tabel werkwijze_rows).
 */

export type WerkwijzeSection = "portals" | "roles" | "ai";

export const WERKWIJZE_SECTIONS: Record<
  WerkwijzeSection,
  { head: string[]; rows: string[][] }
> = {
  portals: {
    head: ["Portaal", "Status", "Wat het doet"],
    rows: [
      [
        "Pansa-medewerkers (/admin)",
        "Bestaat",
        "Rollen super_admin, hr_staff en recruiter.",
      ],
      [
        "Klantportaal (/client)",
        "Bestaat",
        "De klant ziet alleen profielen die HR deelt, geeft feedback en vraagt vacatures aan.",
      ],
      [
        "Kandidaatportaal (/candidate)",
        "Deels",
        "Eigen status en gegevens. HR (super_admin of hr_staff) nodigt een kandidaat uit via het kaartje Kandidaatportaal op de sollicitatie: de kandidaat krijgt een mail en kiest zelf een wachtwoord. Er wordt geen account aangemaakt bij solliciteren.",
      ],
      [
        "Extern recruiter of consultant",
        "Ontbreekt",
        "Geen rol en geen login. De rol recruiter is een interne medewerker.",
      ],
    ],
  },
  roles: {
    head: ["Rol", "Login", "Kan"],
    rows: [
      [
        "super_admin",
        "/admin",
        "Alles van HR, plus gebruikers en rollen, API-sleutels, webhooks, mail, audit-log en functiecategorieën.",
      ],
      [
        "hr_staff",
        "/admin",
        "Kandidaten, sollicitaties, interviews, contracten, onboarding, export, klanten en leveranciers.",
      ],
      [
        "recruiter",
        "/admin",
        "In de code geen verschil met hr_staff. Zelfde schermen en rechten.",
      ],
      [
        "client",
        "/client",
        "Gedeelde profielen bekijken, feedback geven en vacature-aanvragen met Req#/RFP-ID# indienen.",
      ],
      [
        "candidate",
        "/candidate",
        "Eigen sollicitatiestatus en contactgegevens, eigen documenten openen.",
      ],
    ],
  },
  ai: {
    head: ["Onderdeel", "Status", "Hoe het nu werkt"],
    rows: [
      [
        "Chat-support",
        "Eenvoudig",
        "Publieke chat-widget die vragen beantwoordt uit de kennisbank, in de taal van de bezoeker. Geen inlog, geen opgeslagen gesprekken, geen doorverwijzing naar een mens.",
      ],
      [
        "RAG",
        "Basis",
        "Alle actieve kennisbank-items gaan mee in elke vraag. Geen vector-database en geen zoekstap.",
      ],
      [
        "AI trainen",
        "Handmatig",
        "Bij Instellingen, AI-training (super_admin): kennis, instructies, voorbeeldantwoorden, feedback en modelkeuze, voor de website-chat en de HR-assistent. Geen upload van documenten en geen fine-tuning.",
      ],
      [
        "AI-OCR",
        "Bestaat",
        "Bij Digitaliseren leest een model een gescand formulier uit. Staff controleert altijd voor het opslaan.",
      ],
      [
        "AI-agent met handelingen",
        "Ontbreekt",
        "Het model kan niets in het systeem doen. Er zijn geen tools of acties.",
      ],
      [
        "E-mail",
        "Code klaar",
        "SMTP staat alleen in omgevingsvariabelen. Bij Instellingen, E-mail staan de outbox, opnieuw proberen en een testmail.",
      ],
    ],
  },
};
