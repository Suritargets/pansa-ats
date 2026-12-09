'use client'
/* eslint-disable react-hooks/set-state-in-effect, react-hooks/preserve-manual-memoization -- meten van DOM-elementen na render */

/**
 * ProductTour.tsx
 * WAT:    Rondleiding met spotlight + uitlegkaart, en een vraagteken-knop om hem opnieuw te starten.
 * WAAROM: Zonder externe bibliotheek. Opent automatisch bij het eerste bezoek (localStorage per omgeving),
 *         daarna alleen via de knop. Stappen waarvan het doel niet zichtbaar is (bv. zijbalk op mobiel)
 *         worden als gecentreerde kaart getoond of overgeslagen als er een tweede doel is.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, CircleHelp, X } from 'lucide-react'
import { TOUR_LABELS, tourSteps, type TourId } from '@/lib/tours'
import { cn } from '@/lib/utils'

const PAD = 8
const CARD_W = 340

function findTarget(names?: string[]): HTMLElement | null {
  if (!names) return null
  for (const n of names) {
    const els = document.querySelectorAll<HTMLElement>(`[data-tour="${n}"]`)
    for (const el of els) {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) return el
    }
  }
  return null
}

export function ProductTour({
  id,
  lang = 'nl',
  buttonClassName,
}: {
  id: TourId
  lang?: 'nl' | 'en'
  buttonClassName?: string
}) {
  const steps = tourSteps(id, lang)
  const L = TOUR_LABELS[lang]
  const storageKey = `pansa-tour-${id}-v1`
  const [open, setOpen] = useState(false)
  const [idx, setIdx] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [mounted, setMounted] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const [cardPos, setCardPos] = useState<{ top: number; left: number } | null>(null)

  useEffect(() => {
    setMounted(true)
    try {
      // Alleen de zichtbare instantie start automatisch (desktop- en mobiele knop bestaan beide).
      const visible = !!btnRef.current && btnRef.current.getBoundingClientRect().width > 0
      if (visible && !localStorage.getItem(storageKey)) {
        const t = setTimeout(() => setOpen(true), 800)
        return () => clearTimeout(t)
      }
    } catch {
      /* opslag geblokkeerd: geen automatische start */
    }
  }, [storageKey])

  const close = useCallback(() => {
    setOpen(false)
    setIdx(0)
    try {
      localStorage.setItem(storageKey, new Date().toISOString())
    } catch {
      /* negeren */
    }
  }, [storageKey])

  const step = steps[idx]

  const measure = useCallback(() => {
    const el = findTarget(step?.target)
    setRect(el ? el.getBoundingClientRect() : null)
  }, [step])

  // Doel in beeld scrollen en meten; opnieuw bij resize/scroll.
  useLayoutEffect(() => {
    if (!open) return
    const el = findTarget(step?.target)
    if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [open, step, measure])

  // Positie van de uitlegkaart.
  useLayoutEffect(() => {
    if (!open) return
    const vw = window.innerWidth
    const vh = window.innerHeight
    const h = cardRef.current?.offsetHeight ?? 220
    const w = Math.min(CARD_W, vw - 24)
    if (!rect) {
      setCardPos({ top: Math.max(12, (vh - h) / 2), left: Math.max(12, (vw - w) / 2) })
      return
    }
    const clampX = (x: number) => Math.min(Math.max(12, x), vw - w - 12)
    const clampY = (y: number) => Math.min(Math.max(12, y), vh - h - 12)
    const below = rect.bottom + PAD + 12
    const above = rect.top - PAD - 12 - h
    const centerX = clampX(rect.left + rect.width / 2 - w / 2)
    if (below + h <= vh - 12) setCardPos({ top: below, left: centerX })
    else if (above >= 12) setCardPos({ top: above, left: centerX })
    else if (rect.right + PAD + 12 + w <= vw - 12) setCardPos({ top: clampY(rect.top), left: rect.right + PAD + 12 })
    else if (rect.left - PAD - 12 - w >= 12) setCardPos({ top: clampY(rect.top), left: rect.left - PAD - 12 - w })
    else setCardPos({ top: clampY(vh - h - 24), left: clampX((vw - w) / 2) })
  }, [open, rect, idx])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight') setIdx((i) => Math.min(i + 1, steps.length - 1))
      else if (e.key === 'ArrowLeft') setIdx((i) => Math.max(i - 1, 0))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close, steps.length])

  const last = idx === steps.length - 1

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          setIdx(0)
          setOpen(true)
        }}
        aria-label={L.help}
        title={L.help}
        className={cn(
          'flex size-10 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-muted',
          buttonClassName,
        )}
      >
        <CircleHelp className="size-5" />
      </button>

      {mounted &&
        open &&
        createPortal(
          <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label={step.title}>
            {/* Spotlight: de schaduw rond het uitgelichte element dimt de rest. */}
            {rect ? (
              <div
                className="pointer-events-none fixed rounded-xl ring-2 ring-white/80 transition-all duration-200"
                style={{
                  top: rect.top - PAD,
                  left: rect.left - PAD,
                  width: rect.width + PAD * 2,
                  height: rect.height + PAD * 2,
                  boxShadow: '0 0 0 9999px rgba(8, 12, 9, 0.72)',
                }}
              />
            ) : (
              <div className="fixed inset-0 bg-[rgba(8,12,9,0.72)]" />
            )}
            {/* Klikken buiten de kaart sluit niet per ongeluk; wel blokkeren we de pagina eronder. */}
            <div className="fixed inset-0" onClick={(e) => e.stopPropagation()} />

            <div
              ref={cardRef}
              className="fixed rounded-2xl bg-white p-5 text-[#10150f] shadow-2xl"
              style={{ width: Math.min(CARD_W, typeof window === 'undefined' ? CARD_W : window.innerWidth - 24), top: cardPos?.top ?? -9999, left: cardPos?.left ?? -9999 }}
            >
              <button
                type="button"
                onClick={close}
                aria-label={L.skip}
                className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full text-[#10150f]/60 hover:bg-black/5"
              >
                <X className="size-4" />
              </button>
              <p className="text-[11px] font-bold tracking-wider text-[#10150f]/55 uppercase">{L.step(idx + 1, steps.length)}</p>
              <h2 className="mt-1 pr-8 font-heading text-2xl leading-tight font-semibold">{step.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#10150f]/80">{step.body}</p>

              <div className="mt-4 flex gap-1" aria-hidden="true">
                {steps.map((_, i) => (
                  <span key={i} className={cn('h-1 flex-1 rounded-full', i <= idx ? 'bg-[var(--color-brand-green)]' : 'bg-black/10')} />
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <button type="button" onClick={close} className="text-sm font-medium text-[#10150f]/60 hover:text-[#10150f]">
                  {L.skip}
                </button>
                <div className="flex gap-2">
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => setIdx(idx - 1)}
                      className="flex h-9 items-center gap-1 rounded-lg border border-black/15 px-3 text-sm font-semibold hover:bg-black/5"
                    >
                      <ChevronLeft className="size-4" />
                      {L.back}
                    </button>
                  )}
                  <button
                    type="button"
                    autoFocus
                    onClick={() => (last ? close() : setIdx(idx + 1))}
                    className="flex h-9 items-center gap-1 rounded-lg bg-[var(--color-brand-green)] px-4 text-sm font-semibold text-white hover:opacity-90"
                  >
                    {last ? L.done : L.next}
                    {!last && <ChevronRight className="size-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
