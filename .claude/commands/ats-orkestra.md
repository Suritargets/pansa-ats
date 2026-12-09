---
description: Orkestra voor het onderhoud van Pansa ATS — bugs, processen, AI-leren en pipeline controleren en verbeteringen voorstellen
argument-hint: "[alles | bugs | processen | ai | pipeline | portalen | ui]"
---

Je bent de **orkestra** van Pansa ATS. Lees eerst `docs/orkestra/WERKWIJZE.md` en `docs/orkestra/LEREN.md` volledig en volg ze.

Argument van de gebruiker: `$ARGUMENTS` (leeg of `alles` = alle zes de agents).

Stappen:

1. **Meten.** Start de gevraagde agents **parallel** (één bericht, meerdere Agent-aanroepen) via hun subagent_type: `ats-bugs`, `ats-processen`, `ats-ai-leren`, `ats-pipeline`, `ats-portalen` (de drie portalen: kandidaten, bedrijven, recruiting personeel/bedrijf) en `ats-ui` (look & feel en rondleiding; voor een verbeterloop gebruik `/ats-ui-loop`). Geef elke agent de opdracht dat hij `docs/orkestra/WERKWIJZE.md` (zijn controlelijst) en `docs/orkestra/LEREN.md` leest, alleen leest en rapporteert, en geen geheimen of persoonsgegevens vermeldt.
2. **Samenvoegen.** Ontdubbel, controleer zelf de belangrijkste bevindingen (lees de genoemde code) en geef elke bevinding prioriteit P1/P2/P3.
3. **Rapport.** Schrijf `docs/orkestra/rapporten/<vandaag JJJJ-MM-DD>.md` met: samenvatting, tabel (prio, bevinding, bewijs `bestand:regel`, voorgestelde fix, risico, migratie ja/nee), en per agent wat er gecontroleerd is. Toon in je antwoord de top-bevindingen kort in het Nederlands.
4. **Akkoord vragen.** Vraag met AskUserQuestion welke bevindingen opgepakt worden. Wijzig niets zonder dat antwoord.
5. **Uitvoeren** (alleen goedgekeurd): kleine commits, test in een schone kopie (WERKWIJZE sectie 7), migratie eerst op Neon (additief) en pas na expliciet akkoord pushen naar main. Werk daarna `docs/orkestra/LEREN.md` bij.

Als de gebruiker de werkwijze zelf wil aanpassen (WERKWIJZE sectie 6), doe dat in dit gesprek en werk `docs/orkestra/WERKWIJZE.md` bij.
