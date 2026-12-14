# Orkestra — werkwijze voor het onderhoud van Pansa ATS

Dit document is de **enige plek** waar je de werkwijze aanpast. De agents en het commando
(`/ats-orkestra`) lezen het bij elke run. Wijzig hier de regels, de cadans of wat er gecontroleerd
wordt; je hoeft de agent-bestanden niet aan te raken.

## 1. Rollen

| Agent | Taak | Mag wijzigen? |
|---|---|---|
| `ats-bugs` | Code, productiefouten, beveiliging, build en tests doorlopen; bevindingen met bewijs | Nee (alleen rapporteren) |
| `ats-processen` | Controleren dat de app het echte Pansa HR-proces volgt (skill `pansa-ats-process`) | Nee |
| `ats-ai-leren` | Chat-kennisbank, HR-assistent en OCR verbeteren uit gebruiks- en feedbackdata | Nee; stelt tekst voor |
| `ats-pipeline` | Funnel, doorlooptijden en knelpunten in de selectiepijplijn | Nee |
| `ats-portalen` | De drie portalen controleren: kandidaten, bedrijven (klantzone) en recruiting personeel/bedrijf (admin) | Nee |
| Orkestra (hoofdsessie) | Start de agents, voegt samen, prioriteert, stelt fixes voor en voert goedgekeurde fixes uit | Ja, na akkoord |

## 2. De cyclus (`/ats-orkestra`)

1. **Meten** — de vijf agents draaien parallel en schrijven elk een korte bevinding.
2. **Samenvoegen** — de orkestra ontdubbelt, geeft elke bevinding een prioriteit (P1 productie/beveiliging/privacy, P2 foutief gedrag, P3 verbetering) en maakt één rapport in `docs/orkestra/rapporten/JJJJ-MM-DD.md`.
3. **Voorstellen** — per bevinding: wat, waarom, voorgestelde fix, risico, of er een migratie nodig is.
4. **Akkoord** — de gebruiker kiest welke bevindingen worden opgepakt. Zonder akkoord wordt er **niets** gewijzigd.
5. **Uitvoeren** — kleine, afzonderlijke commits; typecheck + lint + build in een schone kopie; migraties eerst op Neon (additief), daarna pas pushen.
6. **Leren** — afgesloten bevindingen en de beslissing komen in `docs/orkestra/LEREN.md` zodat dezelfde fout niet terugkomt en de controlelijsten groeien.

## 3. Vaste regels (veiligheid)

- Nooit pushen, migraties draaien, e-mails sturen, gebruikers/clients wijzigen of PR's sluiten zonder expliciet akkoord van de gebruiker in dat gesprek.
- Geheimen (wachtwoorden, sleutels, tokens, `DATABASE_URL`) worden nooit afgedrukt of in rapporten gezet. Alleen vermelden *dat* ze aanwezig of afwezig zijn.
- Productiedata alleen lezen (SELECT), en alleen aantallen of geanonimiseerde patronen; geen namen, ID-nummers, e-mailadressen of documentinhoud in rapporten.
- Nieuwe gegevens → nieuwe tabel (geen kolommen toevoegen aan gedeelde tabellen; dat brak eerder alle queries).
- Next.js 16: lees eerst `node_modules/next/dist/docs/` voor je Next-code aanpast (zie `AGENTS.md`).
- Het Pansa-proces in de skill `pansa-ats-process` wint van algemene ATS-aannames.

## 4. Cadans (aanpasbaar)

| Wat | Hoe vaak | Wie start het |
|---|---|---|
| Volledige cyclus | wekelijks, of na elke grote release | gebruiker: `/ats-orkestra` |
| Alleen bugs + productiefouten | na elke deployment | `/ats-orkestra bugs` |
| AI-leren (kennisbank/OCR) | maandelijks, of na veel chatgebruik | `/ats-orkestra ai` |
| Pipeline-analyse | maandelijks | `/ats-orkestra pipeline` |
| Portalen (kandidaten, bedrijven, recruiting) | na elke release die een portaal raakt | `/ats-orkestra portalen` |
| Proces-controle | bij nieuwe/gewijzigde HR-documenten | `/ats-orkestra processen` |

Wil je automatisch op schema (cloud-routine)? Zeg het; dat is bewust nog niet aangezet.

## 5. Controlelijsten (pas aan wat je wilt laten controleren)

### Bugs & beveiliging (`ats-bugs`)
- [ ] `npx tsc --noEmit`, lint en `next build` in een schone kopie (zie sectie 7)
- [ ] Vercel: runtime-fouten en laatste deployment-status
- [ ] Server actions: elke actie begint met `requireSession([...rollen])`; id's uit de URL worden tegen de eigenaar/scope gecontroleerd
- [ ] Publieke routes (`/apply`, `/request-staffing`, `/api/chat`, `/embed/*`, `/api/vacancy-image`) geven geen privégegevens en zijn tegen misbruik beperkt
- [ ] Verwijderen/wijzigen gebeurt altijd binnen de juiste sollicitatie/client (geen "delete by id only")
- [ ] Statusovergangen van sollicitaties lopen via `updateApplicationStatus` (volgorde, reden bij afwijzen)
- [ ] Mail-outbox: geen blijvend `failed`/`pending` items; `CRON_SECRET` aanwezig
- [ ] Migraties in `drizzle/migrations` komen overeen met wat op Neon staat
- [ ] Open dagelijkse PR's (`daily/*`): dubbel of verouderd?
- [ ] Toegangsrechten per medewerker (`src/lib/access.ts`, `access-areas.ts`): elke pagina gebruikt `requireAccess(onderdeel,'read')`, elke server action/API `edit`; "none" wint; verlopen regels vallen terug op rol; `users`-beheer blijft super_admin
- [ ] Beheerschermen Instellingen (Formulieren, Onboarding-stappen, Interviewvragen): acties eisen `settings`+`edit`; invoer begrensd; verwijderen van gebruikte stappen geblokkeerd
- [ ] Eigen formuliervragen (`form_questions`/`form_answers`): publieke inzendingen valideren verplicht/type/keuzes server-side; antwoorden alleen leesbaar voor staff met `applications`/`clientzone`; geen misbruik (lengte, aantal)
- [ ] Vacatures zijn alleen publiek na expliciet publiceren (`vacancyPostings.published`)

### Processen (`ats-processen`)
- [ ] Pipeline-stappen en statussen volgen PGC-HR-PR-0501-05 (werving, selectie, introductie)
- [ ] Formuliervelden komen overeen met de F-formulieren (registratie, CV, interviews, antecedenten, induction, basisgegevens, arbeidsovereenkomst)
- [ ] Personeelsdossier-index, contracten/badges, onboarding-stappen per bedrijf
- [ ] Rollen: wie mag wat (super_admin, hr_staff, recruiter, marketing, client, candidate) en de toegangsregels per medewerker
- [ ] Statusflow: stap terug, heropenen, Ingetrokken en Afwijzen (reden verplicht, geschiedenis klopt)
- [ ] Onboarding-stappen en interviewvragen zijn beheerbaar en komen overeen met F-formulieren / PGC-HR-PR-0501-05
- [ ] Klant- en kandidaatportaal tonen alleen wat het proces toestaat
- [ ] Assessment (tab op de sollicitatie) volgt de vier onderdelen uit het proces; uitslag en afnemer vastgelegd, alleen wijzigbaar met `applications`+`edit`, niet zichtbaar in kandidaat- of klantportaal
- [ ] Optionele onboarding-stappen (`onboarding_optional_steps`) tellen niet mee voor de voortgang; controleer dat geen verplichte processtap als optioneel staat

### AI-leren (`ats-ai-leren`)
- [ ] Chat: vragen zonder goed antwoord (uit `ai_chat_log`), feedback, testchat-resultaten → voorstel voor nieuwe kennisbank-items, instructies, voorbeeldantwoorden
- [ ] HR-assistent: terugkerende vragen die de kennisbank mist
- [ ] OCR: velden die vaak handmatig gecorrigeerd worden, modelkeuze/kosten (aantallen uit `ai_usage`)
- [ ] Kosten per feature en per model vs. maandbudget

### Pipeline (`ats-pipeline`)
- [ ] Funnel per fase (rapportage), uitval per fase, redenen van afwijzing
- [ ] Gemiddelde tijd per fase; sollicitaties die langer dan X dagen in dezelfde fase staan
- [ ] Knelpunten per bedrijf/functie/branche; bronnen met de beste doorstroom
- [ ] Voorstel voor aanpassing van de werkwijze (bijv. extra tussenstap, automatische herinnering)

### Portalen (`ats-portalen`)
**Kandidaten**
- [ ] Registreren/solliciteren (`/apply`), vacatures (`/vacatures`, met eigen tekst en foto), uitnodiging en wachtwoord instellen, eigen sollicitaties, profiel
- [ ] Kandidaat ziet alleen eigen gegevens en documenten; geen interne notities of scores
**Bedrijven (klantzone)**
- [ ] Dashboard, kandidaten, vacatures/aanvragen, bedrijfsprofiel, feedback; alleen gedeelde profielen van de eigen client
- [ ] Taal NL/EN: schakelaar werkt, alle teksten vertaald, talen per client door HR ingesteld
- [ ] Bedrijfsregistratie en aanvraagformulier (publiek) zonder koppeling aan bestaande clients
**Recruiting personeel / bedrijf (Pansa)**
- [ ] Rollen en rechten: super_admin, hr_staff, recruiter (wat ziet/doet wie); externe recruiter beperkt tot eigen werk
- [ ] Admin-menu per rol, vacatures plaatsen/bewerken, delen met client (talen), kandidaat-accounts, trainingen, onboarding, payroll-export
**Alle portalen**
- [ ] Eigen vragen op `/apply` (laatste stap) en `/request-staffing` zichtbaar, verplicht afgedwongen, NL/EN-tekst, mobiel
- [ ] Rondleiding (`?`-knop) en favicon/OG-image aanwezig
- [ ] Chat-widget aanwezig waar bedoeld; mobiele weergave; lege toestanden en foutmeldingen

## 6. Werkwijze aanpassen

Wil je de pijplijn of het proces zelf veranderen? Beschrijf het in je eigen woorden aan de orkestra
("na het interview wil ik altijd een referentiecheck vóór het aanbod"). De orkestra:
1. vergelijkt dit met `pansa-ats-process` en de huidige statusflow (`PIPELINE_FLOW` in `src/services/applications.ts`),
2. toont wat er in schema, UI en documenten moet veranderen en wat het effect is op bestaande data,
3. werkt na jouw akkoord eerst `pansa-ats-process` (bron van de waarheid) en pas dan de code bij.

## 7. Bouwen en testen (schone kopie)

De `node_modules` in deze map zijn Windows-modules en bevatten niet alles. Test daarom in een tijdelijke kopie:
kopieer het project (zonder `node_modules`, `.next`, `.git`, `.env*`, `.vercel`) naar een tijdelijke map, `npm ci`, dan
`npx tsc --noEmit`, `npx eslint <gewijzigde map>` en `npx next build`. De bekende ontbrekende pakketten
`xlsx` en `qrcode-generator` in de lokale map zijn geen echte fouten.
