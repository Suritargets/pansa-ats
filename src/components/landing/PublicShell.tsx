/**
 * PublicShell.tsx
 * WAT:    Donkere schil voor de publieke pagina's achter de voorpagina (vacatures, trainingen, nieuws,
 *         bedrijven, talentenpool, diensten): topbar met logo en navigatie, paginakop, voettekst.
 * WAAROM: Server component — zelfde kleuren/clip-hoeken als LandingPage zodat het één site blijft.
 *         `mode` bepaalt de accentkleur (lime voor kandidaten, geel voor bedrijven) en de navigatie.
 */

import { existsSync } from 'node:fs'
import { join } from 'node:path'
import Link from 'next/link'
import { RegistrationShell } from '@/components/landing/RegistrationShell'
import { cn } from '@/lib/utils'

export type PublicMode = 'werkzoeken' | 'bedrijven'

export function logoSrc(): string | null {
  return ['logo.svg', 'logo.png'].map((f) => `/landing/${f}`).find((f) => existsSync(join(process.cwd(), 'public', f))) ?? null
}

export function PublicShell({
  mode,
  eyebrow = 'Pansa Group',
  title,
  intro,
  children,
}: {
  mode: PublicMode
  eyebrow?: string
  title: string
  intro?: string
  children: React.ReactNode
}) {
  // Dezelfde donkere foto-kop, header en footer als /vacatures en /apply; de inhoud staat op witte clip-tech-panelen.
  return (
    <RegistrationShell mode={mode} eyebrow={eyebrow} title={title} intro={intro} card={false} aside={false}>
      {children}
    </RegistrationShell>
  )
}

/** Donker paneel met afgeschuinde hoeken — de bouwsteen van alle publieke pagina's. */
export function Panel({ className, children, id }: { className?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className={cn('public-fields clip-tech-sm scroll-mt-24 border border-black/10 bg-white p-5 text-[#10150f] shadow-sm', className)}>
      {children}
    </section>
  )
}

export function PanelTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-heading text-2xl leading-none font-semibold tracking-wide uppercase">{children}</h2>
}

export function Tag({ children, tone = 'outline' }: { children: React.ReactNode; tone?: 'outline' | 'mode' | 'green' }) {
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase',
        tone === 'outline' && 'border border-black/15 text-[#10150f]/80',
        tone === 'mode' && 'bg-[var(--mode)] text-white',
        tone === 'green' && 'bg-[var(--color-brand-green)] text-white'
      )}
    >
      {children}
    </span>
  )
}

/** Gele actieknop (zelfde als de CTA op de voorpagina). */
export function CtaLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="clip-tech-sm inline-flex items-center gap-2 self-start bg-[var(--color-brand-yellow)] px-5 py-3 font-heading text-xl font-semibold tracking-wide text-[#0b100c] uppercase hover:bg-[#ffd94d] focus-visible:ring-4 focus-visible:ring-black/20 focus-visible:outline-none"
    >
      {children}
    </Link>
  )
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-white/20 px-4 py-8 text-center text-white/70">{children}</p>
}
