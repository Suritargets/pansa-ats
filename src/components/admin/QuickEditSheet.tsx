'use client'

/**
 * QuickEditSheet.tsx
 * WAT:    Icoonknop in een overzichtsrij die een zijpaneel opent om snel iets te wijzigen, zonder de lijst te verlaten.
 *         `children` is een functie die een `close()` krijgt; na opslaan sluit het paneel en ververst de lijst.
 */

import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'

export function QuickEditSheet({
  label,
  title,
  description,
  children,
}: {
  /** Toegankelijke naam van de knop, bv. "Pansa snel bewerken". */
  label: string
  title: string
  description?: string
  children: (close: () => void) => ReactNode
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  function close() {
    setOpen(false)
    router.refresh()
  }

  return (
    <>
      <Button type="button" variant="ghost" size="icon-sm" aria-label={label} title="Snel bewerken" onClick={(e) => { e.stopPropagation(); setOpen(true) }}>
        <Zap className="size-4" />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            {description && <SheetDescription>{description}</SheetDescription>}
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-6 py-4">{open && children(close)}</div>
        </SheetContent>
      </Sheet>
    </>
  )
}
