# Orkestra — leerlogboek

Korte regels over wat er fout ging en hoe het voortaan voorkomen wordt. De agents lezen dit bestand
en voegen nieuwe controles toe aan de lijsten in `WERKWIJZE.md`. Nieuwste bovenaan.

- **Nieuwe gegevens in een eigen tabel.** Een extra kolom op een gedeelde tabel (zoals "audience") brak eerder alle queries zolang de migratie niet op Neon stond. Nieuwe functies krijgen een losse tabel en een terugval als die tabel nog ontbreekt.
- **Verwijderen altijd binnen de eigenaar.** Ontdelen en referentiecontroles verwijderden alleen op id; nu ook op sollicitatie-id.
- **Publieke formulieren koppelen nooit aan bestaande clients op e-mailadres.** E-mailadressen zijn niet geheim.
- **Een statusveld dat nooit verandert is een bug.** Payroll-batch bleef eeuwig "pending"; controleer bij elke status-enum waar elke waarde gezet wordt.
- **Rapportage telt wat er is, niet wat er gelogd is.** Funnel "Nieuw" miste de historieregel bij indienen.
- **Tegenwoordige tijd van geheimen.** Rotatie van het Neon-wachtwoord gaf een productiefout (500). Controleer na elke integratie-wijziging of `DATABASE_URL` in Production staat.
