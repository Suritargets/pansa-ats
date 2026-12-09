# UI-controlelijst (voorpagina-stijl)

Referentie is de voorpagina (`src/app/page.tsx`, `src/components/landing/*`). Elke publieke pagina en elk portaal moet hier gelijk aan voelen.

## Tokens
- Donker `#0b100c`, kaart `#121812` met `ring-white/10`; accent via `--mode`: lime (kandidaten) of geel (bedrijven).
- Koppen: `font-heading` (Teko, hoofdletters) voor blokkoppen; paginatitel `font-sans font-black italic uppercase` in `--mode`.
- Vormen: `clip-tech` / `clip-tech-sm` / `clip-tab`; knoppen vlak met `--mode`-achtergrond en donkere tekst, hoofdletters.
- Foto-kop met donkere gradient (zie `RegistrationShell`); formulieren en leesteksten op witte `clip-tech`-kaart.

## Pagina's die worden gecontroleerd
Publiek: `/`, `/apply`, `/request-staffing`, `/vacatures`, `/vacatures/<slug>`, `/trainingen`, `/nieuws`, `/bedrijven`, `/diensten`, `/talentenpool`, `/candidate`, `/client`.
Portalen (ingelogd): `/candidate/home`, `/client/dashboard`, `/admin/dashboard`, `/admin/marketing`.

## Controles per pagina (desktop 1280 en mobiel 390 breed)
1. Zelfde header (logo, nav, Inloggen) en footer als de voorpagina; geen oude lichte `PublicShell`/`PortalShell`-look op publieke pagina's.
2. Alleen tokens hierboven; geen losse kleuren, geen standaard afgeronde `rounded-2xl` kaarten op publieke pagina's.
3. Contrast: tekst op donker minimaal `text-white/70`; formuliervelden zichtbaar gelabeld.
4. Geen horizontale scroll op mobiel, knoppen minimaal 40 px hoog, tap-doelen niet overlappend (chat, taalschakelaar, tourknop).
5. Lege, laad- en foutstaten zijn in dezelfde stijl.
6. Rondleiding (`src/lib/tours.ts`): elk `data-tour`-doel bestaat nog in de shells en elke stap past bij het huidige menu.
