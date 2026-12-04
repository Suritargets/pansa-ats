'use client'

/**
 * StatusActions.tsx
 * WAT:    Knoppen om de sollicitatie-status te verzetten ("Volgende stap") of af te wijzen.
 *         `layout="inline"` zet ze naast elkaar in de kopkaart; `"stack"` onder elkaar in een paneel.
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, CircleX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { updateApplicationStatus } from '@/services/applications'
import { APPLICATION_STATUS_LABELS, type ApplicationStatus } from '@/types/database'
import { cn } from '@/lib/utils'

export function StatusActions({
  applicationId,
  currentStatus,
  nextStatus,
  layout = 'stack',
}: {
  applicationId: string
  currentStatus: ApplicationStatus
  nextStatus: ApplicationStatus | null
  layout?: 'stack' | 'inline'
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [rejectOpen, setRejectOpen] = useState(false)
  const [reason, setReason] = useState('')

  function advance(target: ApplicationStatus, note?: string) {
    setError(null)
    startTransition(async () => {
      const result = await updateApplicationStatus(applicationId, currentStatus, target, note)
      if (!result.success) setError(result.error)
      else {
        setRejectOpen(false)
        setReason('')
        router.refresh()
      }
    })
  }

  const inline = layout === 'inline'
  const closed = currentStatus === 'rejected' || currentStatus === 'withdrawn'

  return (
    <div className={cn(inline ? 'flex flex-wrap items-center gap-2' : 'space-y-2')}>
      {error && !rejectOpen && <p className="w-full text-sm text-destructive">{error}</p>}
      {nextStatus && (
        <Button className={cn(!inline && 'w-full')} disabled={isPending} onClick={() => advance(nextStatus)}>
          {inline ? 'Volgende stap' : `Verzet naar "${APPLICATION_STATUS_LABELS[nextStatus]}"`}
          <ArrowRight className="size-4" />
        </Button>
      )}
      {!closed && (
        <Button variant={inline ? 'outline' : 'destructive'} className={cn(!inline && 'w-full', inline && 'text-destructive')} disabled={isPending} onClick={() => setRejectOpen(true)}>
          <CircleX className="size-4" />
          Afwijzen
        </Button>
      )}
      {inline && nextStatus && (
        <span className="text-xs text-muted-foreground">
          Volgende: {APPLICATION_STATUS_LABELS[nextStatus]}
        </span>
      )}
      <AlertDialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sollicitatie afwijzen?</AlertDialogTitle>
            <AlertDialogDescription>
              De sollicitatie wordt gesloten en kan hier niet meer verder in het proces. De reden wordt in de
              statusgeschiedenis bewaard.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor={`reject-reason-${applicationId}`}>Reden van afwijzing</Label>
            <Textarea
              id={`reject-reason-${applicationId}`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              maxLength={500}
              placeholder="bv. Geen geldige papieren, functie vervuld, ..."
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <AlertDialogFooter>
            <Button variant="outline" disabled={isPending} onClick={() => setRejectOpen(false)}>
              Annuleren
            </Button>
            <Button variant="destructive" disabled={isPending || reason.trim().length === 0} onClick={() => advance('rejected', reason)}>
              <CircleX className="size-4" />
              Afwijzen
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
