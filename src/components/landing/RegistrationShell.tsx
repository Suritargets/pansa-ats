/**
 * RegistrationShell.tsx
 * WAT:    Schil voor de registratiepagina's (/apply en /request-staffing) in het ontwerp van de voorpagina:
 *         donkere industriële foto-kop, afgeschuinde hoeken, Teko-koppen en lime (kandidaten) of geel (bedrijven)
 *         als accent. Het formulier staat in een witte kaart; ernaast een kolom met "Zo werkt het" en "Wat heb je nodig".
 * WAAROM: De oude schil was licht en kaal en week af van de voorpagina. De andere publieke pagina's
 *         (PublicShell) blijven ongewijzigd.
 */

import Link from 'next/link'
import { Check, ChevronLeft, LogIn, Mail, MapPin } from 'lucide-react'
import { LogoMark } from '@/components/landing/LogoMark'
import { logoSrc, type PublicMode } from '@/components/landing/PublicShell'

const CONTENT: Record<PublicMode, { image: string; steps: string[]; needs: string[]; nav: { label: string; href: string }[] }> = {
  werkzoeken: {
    image: 'hero',
    steps: ['Registreer je met het formulier', 'HR beoordeelt je gegevens', 'Gesprek met Pansa HR', 'Plaatsing, inductie en start on site'],
    needs: ['ID- of paspoortnummer', 'Je CV en eventuele diploma’s', 'Bewijs van goed gedrag (indien aanwezig)', 'Contactgegevens van referenties'],
    nav: [
      { label: 'Vacatures', href: '/vacatures' },
      { label: 'Trainingen', href: '/trainingen' },
      { label: 'Nieuws', href: '/nieuws' },
      { label: 'Bedrijven', href: '/bedrijven' },
    ],
  },
  bedrijven: {
    image: 'vacature-plaatsen',
    steps: ['Registreer je bedrijf en vraag personeel aan', 'Pansa neemt contact met je op', 'Selectie en voorstel van kandidaten', 'Plaatsing en begeleiding on site'],
    needs: ['Gewenste functie en aantal medewerkers', 'Projectlocatie en startdatum', 'Functie-eisen per categorie (optioneel)', 'Je referentienummer (Req# / RFP-ID#)'],
    nav: [
      { label: 'Vacature plaatsen', href: '/request-staffing' },
      { label: 'Talentenpool', href: '/talentenpool' },
      { label: 'Diensten', href: '/diensten' },
      { label: 'Bedrijven', href: '/bedrijven' },
    ],
  },
}

export function RegistrationShell({
  mode,
  eyebrow,
  title,
  intro,
  children,
  aside,
  card = true,
  imageUrl,
  backHref,
  backLabel = 'Terug naar de voorpagina',
  loginHref,
  loginLabel = 'Inloggen',
}: {
  mode: PublicMode
  eyebrow: string
  title: string
  intro?: string
  children: React.ReactNode
  /** Eigen zijkolom; weggelaten = "Zo werkt het"-kolom, `false` = geen zijkolom. */
  aside?: React.ReactNode | false
  /** Zet de inhoud in een witte kaart (standaard); uit = direct op de donkere achtergrond. */
  card?: boolean
  /** Eigen foto voor de kop (bv. vacaturefoto). */
  imageUrl?: string | null
  backHref?: string
  backLabel?: string
  loginHref?: string
  loginLabel?: string
}) {
  const logo = logoSrc()
  const isCandidate = mode === 'werkzoeken'
  const content = CONTENT[mode]

  return (
    <div
      className="landing min-h-screen bg-[#0b100c] text-white"
      style={{ ['--mode' as string]: isCandidate ? 'var(--color-brand-lime)' : 'var(--color-brand-yellow)' }}
    >
      {/* Foto-kop */}
      <div className="relative overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${imageUrl ?? `/landing/${content.image}.jpg`}), radial-gradient(90% 60% at 60% 35%, #3b3a1f 0%, #1a2416 45%, #0b100c 100%)` }}
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,16,12,.6)_0%,rgba(11,16,12,.35)_35%,rgba(11,16,12,.85)_80%,#0b100c_100%)]" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 pt-5 sm:px-8">
          <header className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href={`/?mode=${mode}`} className="flex items-center gap-3">
              <LogoMark src={logo} size={52} />
              {!logo && (
                <span className="font-heading text-2xl leading-none font-semibold tracking-wide">
                  PANSA GROUP
                  <span className="block text-base font-normal tracking-wider text-white/85">OF COMPANIES N.V.</span>
                </span>
              )}
            </Link>
            <nav className="hidden gap-1 text-sm font-semibold md:flex lg:mx-auto">
              {content.nav.map((item) => (
                <Link key={item.href} href={item.href} className="rounded-lg px-3 py-2 text-white/85 hover:bg-white/10 hover:text-white">
                  {item.label}
                </Link>
              ))}
            </nav>
            <Link
              href={loginHref ?? (isCandidate ? '/candidate' : '/client')}
              className="ml-auto flex items-center gap-2 rounded-lg border border-white/15 bg-black/40 px-4 py-2 text-sm font-semibold transition-colors hover:bg-white/10"
            >
              <LogIn className="size-4" />
              {loginLabel}
            </Link>
          </header>

          <section className="pt-12 pb-10 sm:pt-16">
            <Link href={backHref ?? `/?mode=${mode}`} className="mb-5 inline-flex items-center gap-1 text-sm text-white/70 hover:text-white">
              <ChevronLeft className="size-4" />
              {backLabel}
            </Link>
            <p className="text-sm font-bold tracking-[0.2em] text-white/80 uppercase">{eyebrow}</p>
            <h1 className="mt-3 max-w-4xl font-sans text-4xl leading-[0.98] font-black tracking-tight uppercase italic [text-shadow:0_2px_16px_rgba(0,0,0,.5)] sm:text-5xl lg:text-6xl">
              <span className="text-[var(--mode)]">{title}</span>
            </h1>
            {intro && <p className="mt-4 max-w-2xl text-lg text-white/85">{intro}</p>}
          </section>
        </div>
      </div>

      {/* Formulier + uitleg */}
      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-8">
        <div className={aside === false ? '' : 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]'}>
          {card ? (
            <div className="public-fields clip-tech overflow-hidden border-t-4 border-[var(--mode)] bg-white text-[#10150f] shadow-2xl">
              <div className="p-5 sm:p-8">{children}</div>
            </div>
          ) : (
            <div>{children}</div>
          )}

          {aside !== false && aside !== undefined && <aside className="space-y-4 lg:sticky lg:top-6">{aside}</aside>}
          {aside === undefined && (
          <aside className="space-y-4 lg:sticky lg:top-6">
            <div className="clip-tech bg-[#121812] p-5 ring-1 ring-white/10">
              <h2 className="font-heading text-2xl leading-none font-semibold tracking-wide text-[var(--mode)] uppercase">Zo werkt het</h2>
              <ol className="mt-4 space-y-3">
                {content.steps.map((step, i) => (
                  <li key={step} className="flex items-start gap-3 text-sm text-white/90">
                    <span className="flex size-7 shrink-0 items-center justify-center bg-[var(--mode)] font-heading text-lg leading-none font-semibold text-[#0b100c]">{i + 1}</span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="clip-tech bg-[#121812] p-5 ring-1 ring-white/10">
              <h2 className="font-heading text-2xl leading-none font-semibold tracking-wide text-white uppercase">Wat heb je nodig?</h2>
              <ul className="mt-4 space-y-2">
                {content.needs.map((need) => (
                  <li key={need} className="flex items-start gap-2.5 text-sm text-white/85">
                    <Check className="mt-0.5 size-4 shrink-0 text-[var(--mode)]" strokeWidth={3} />
                    {need}
                  </li>
                ))}
              </ul>
            </div>
            <div className="clip-tech-sm space-y-1.5 bg-black/45 p-4 text-sm text-white/80 ring-1 ring-white/10">
              <p className="flex items-center gap-2"><Mail className="size-4 shrink-0" />recruitment@hpsnv.com</p>
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0" />Martin Luther Kingweg km 23, Para, Suriname</p>
            </div>
          </aside>
          )}
        </div>
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-10 text-sm text-white/50 sm:px-8">© Pansa Group of Companies N.V.</footer>
    </div>
  )
}
