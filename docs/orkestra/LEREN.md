# Orkestra — leerlogboek

Korte regels over wat er fout ging en hoe het voortaan voorkomen wordt. De agents lezen dit bestand
en voegen nieuwe controles toe aan de lijsten in `WERKWIJZE.md`. Nieuwste bovenaan.

- **Kopieer nooit `.env*` naar een testkopie.** Een UI-controle nam `.env.local` mee en draaide kort tegen de echte database. Sluit `.env*` uit bij het kopiëren (WERKWIJZE sectie 7).
- **Open publieke endpoints hebben invoergrenzen nodig.** `/api/chat` nam elke rol en onbeperkte lengte aan; begrens rol, lengte en aantal per IP.
- **Seed, skill en commentaar moeten hetzelfde zeggen.** Seed zaait alleen een lege tabel; de skill en een hint beweerden het tegendeel. Nieuwe onboarding-stappen in bestaande databases komen via Instellingen.
- **Een gedeelde schil bepaalt de look van alle pagina's.** Eén `PublicShell` aanpassen is genoeg om vijf pagina's gelijk te trekken; controleer daarna tekstkleuren in panelen.
- **Een nieuwe formulierfunctie raakt alle ingangen.** Eigen formuliervragen stonden alleen op /apply en /request-staffing; de embeds en de API vergaten ze, terwijl de server wel verplicht afdwong. Zoek bij elke wijziging aan een formulier ook `/embed/*` en `/api/v1/*`.
- **Rechten gelden ook voor zoeken en lijsten.** De globale zoekactie controleerde één onderdeel en doorzocht er vier. Controleer bij elk "geen toegang"-model elke plek die gegevens van een ander onderdeel toont.
- **Fail-open bij een databasefout is een lek.** Alleen een ontbrekende tabel (42P01) mag terugvallen op de rolstandaard; elke andere fout moet doorgegeven worden.
- **Tel unieke sollicitaties, geen historieregels.** Zodra terugzetten bestaat, telt een regel-telling dubbel (funnel, plaatsingen).
- **Beheerbare gegevens niet opnieuw zaaien.** De seed zette hernoemde of verwijderde onboarding-stappen terug; zaai alleen in een lege tabel.
- **Knoppen verbergen bij 'lezen'.** De server blokkeert al, maar toon geen knoppen die een fout geven (`canEdit` doorgeven).
- **Publieke formulieren hebben een rem nodig.** Rate limit per IP en e-mail (uit het audit-log, zonder migratie) plus een honeypot.

- **Nieuwe gegevens in een eigen tabel.** Een extra kolom op een gedeelde tabel (zoals "audience") brak eerder alle queries zolang de migratie niet op Neon stond. Nieuwe functies krijgen een losse tabel en een terugval als die tabel nog ontbreekt.
- **Verwijderen altijd binnen de eigenaar.** Ontdelen en referentiecontroles verwijderden alleen op id; nu ook op sollicitatie-id.
- **Publieke formulieren koppelen nooit aan bestaande clients op e-mailadres.** E-mailadressen zijn niet geheim.
- **Een statusveld dat nooit verandert is een bug.** Payroll-batch bleef eeuwig "pending"; controleer bij elke status-enum waar elke waarde gezet wordt.
- **Rapportage telt wat er is, niet wat er gelogd is.** Funnel "Nieuw" miste de historieregel bij indienen.
- **Tegenwoordige tijd van geheimen.** Rotatie van het Neon-wachtwoord gaf een productiefout (500). Controleer na elke integratie-wijziging of `DATABASE_URL` in Production staat.
