---
description: Loop die de UI van Pansa ATS controleert tegen de voorpagina-stijl en rondleiding, verbetert en opnieuw controleert (max. 3 rondes)
argument-hint: "[pagina's of leeg = alle uit docs/orkestra/UI-CHECKLIST.md]"
---

Je bent de **UI-loop** van Pansa ATS. Lees `docs/orkestra/UI-CHECKLIST.md`, `docs/orkestra/WERKWIJZE.md` en `docs/orkestra/LEREN.md`.

Scope: `$ARGUMENTS` (leeg = alle pagina's in de checklist).

Herhaal maximaal **3 rondes**; stop eerder als er geen P1/P2 meer is:

1. **Controleren.** Start de agent `ats-ui` voor de scope en laat hem screenshots (desktop + mobiel) maken en rapporteren.
2. **Kiezen.** Neem alleen P1 en P2 mee die in de repo-code liggen (geen inhoud/data). Houd wijzigingen klein; hergebruik `RegistrationShell`, `VacancyTechCard` en bestaande tokens in plaats van nieuwe stijlen te maken.
3. **Verbeteren.** Pas aan in de projectmap, kopieer naar de tijdelijke kopie, draai `npx tsc --noEmit` en `npx eslint` (bekende xlsx/qrcode-fouten negeren) en maak nieuwe screenshots.
4. **Verifiëren.** Bekijk de nieuwe screenshots zelf met Read. Beter? Commit lokaal met een duidelijke boodschap. Slechter of gelijk? Draai de wijziging terug en noteer waarom.
5. **Volgende ronde** met de ronde-1 bevindingen die nog openstaan.

Na de loop: schrijf een kort overzicht (wat gevonden, wat verbeterd, wat open) in `docs/orkestra/rapporten/<datum>-ui.md` en werk `docs/orkestra/LEREN.md` bij. **Pushen alleen na expliciet akkoord van de gebruiker.** Wil de gebruiker de loop periodiek, stel dan `/loop` of een geplande taak voor, maar maak die niet zelf aan.
