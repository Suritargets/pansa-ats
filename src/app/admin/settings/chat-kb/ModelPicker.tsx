'use client'

/**
 * ModelPicker.tsx
 * WAT:    Tekstveld voor een model-ID met een doorzoekbare lijst eronder, met per model de prijs per
 *         miljoen tokens (in / uit), "GRATIS" en "vision". Je mag ook zelf een ID typen.
 * WAAROM: Een <datalist> toont geen kolommen of prijzen betrouwbaar; hier is de prijs altijd zichtbaar.
 */

import { useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import type { ModelChoice } from '@/lib/ai-assistant'
import { cn } from '@/lib/utils'

const MAX_ROWS = 50

function money(n: number | undefined): string {
  if (n === undefined) return '?'
  return `$${n < 1 ? n.toFixed(2) : n < 10 ? n.toFixed(2) : n.toFixed(0)}`
}

export function ModelPicker({ id, name, value, choices }: { id: string; name: string; value: string; choices: ModelChoice[] }) {
  const [text, setText] = useState(value)
  const [open, setOpen] = useState(false)
  const [onlyFree, setOnlyFree] = useState(false)

  const selected = choices.find((c) => c.id === text)

  const rows = useMemo(() => {
    const q = text.trim().toLowerCase()
    // Staat er precies een bestaand model in het veld, dan de hele lijst tonen om te kunnen wisselen.
    const query = selected ? '' : q
    return choices
      .filter((c) => (!onlyFree || c.free) && (!query || c.id.toLowerCase().includes(query) || (c.name ?? '').toLowerCase().includes(query)))
      .slice(0, MAX_ROWS)
  }, [choices, text, selected, onlyFree])

  return (
    <div className="relative">
      <Input
        id={id}
        name={name}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        placeholder="leverancier/modelnaam"
        autoComplete="off"
        spellCheck={false}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
      />
      {selected && (
        <p className="mt-1 text-xs text-muted-foreground">
          {selected.free ? 'GRATIS' : `${money(selected.inputPerM)} in / ${money(selected.outputPerM)} uit per 1M tokens`}
          {selected.vision ? ' · vision' : ''}
        </p>
      )}
      {open && (
        <div
          id={`${id}-list`}
          role="listbox"
          className="absolute z-30 mt-1 max-h-80 w-[28rem] max-w-[90vw] overflow-y-auto rounded-lg border border-border bg-popover text-popover-foreground shadow-lg"
          onMouseDown={(e) => e.preventDefault()}
        >
          <div className="sticky top-0 flex items-center justify-between border-b border-border bg-popover px-3 py-1.5 text-xs text-muted-foreground">
            <span>Prijs per 1M tokens (in / uit)</span>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} /> Alleen gratis
            </label>
          </div>
          {rows.length === 0 && <p className="px-3 py-3 text-sm text-muted-foreground">Geen model gevonden; je kunt zelf een ID typen.</p>}
          {rows.map((c) => (
            <button
              key={c.id}
              type="button"
              role="option"
              aria-selected={c.id === text}
              onClick={() => {
                setText(c.id)
                setOpen(false)
              }}
              className={cn('flex w-full items-center justify-between gap-3 px-3 py-1.5 text-left text-sm hover:bg-muted', c.id === text && 'bg-muted')}
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{c.name ?? c.id}</span>
                <span className="block truncate text-xs text-muted-foreground">{c.id}</span>
              </span>
              <span className="shrink-0 text-right text-xs">
                {c.free ? (
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-800">GRATIS</span>
                ) : (
                  <span className="tabular-nums">{money(c.inputPerM)} / {money(c.outputPerM)}</span>
                )}
                {c.vision && <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5">vision</span>}
              </span>
            </button>
          ))}
          {rows.length === MAX_ROWS && <p className="px-3 py-2 text-xs text-muted-foreground">Eerste {MAX_ROWS} resultaten; typ om te verfijnen.</p>}
        </div>
      )}
    </div>
  )
}
