'use client'

/**
 * CandidateAccountPanel.tsx
 * WAT:    Kaartje op het sollicitatiedetail: heeft deze kandidaat een login voor het kandidaatportaal, en
 *         een knop om uit te nodigen of een nieuwe link te sturen. Alleen voor super_admin en hr_staff.
 */

import { useState, useTransition } from 'react'
import { Check, Copy, KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { inviteCandidateAccount, type CandidateInviteResult } from '@/services/candidate-accounts'
import { formatDate } from '@/lib/utils'

export function CandidateAccountPanel({
  candidateId,
  applicationId,
  candidateEmail,
  account,
}: {
  candidateId: string
  applicationId: string
  candidateEmail: string | null
  account: { email: string; active: boolean; lastLoginAt: Date | null; passwordChangedAt: Date | null } | null
}) {
  const [isPending, startTransition] = useTransition()
  const [result, setResult] = useState<CandidateInviteResult | null>(null)
  const [copied, setCopied] = useState(false)

  const hasPassword = Boolean(account?.passwordChangedAt || account?.lastLoginAt)
  const canInvite = account ? account.active : Boolean(candidateEmail)

  function invite() {
    setResult(null)
    setCopied(false)
    startTransition(async () => {
      setResult(await inviteCandidateAccount(candidateId, applicationId))
    })
  }

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      // Kopiëren kan geblokkeerd zijn; de link staat zichtbaar in het veld en is te selecteren.
    }
  }

  let statusText: string
  if (!account) statusText = candidateEmail ? 'Nog geen account voor het kandidaatportaal.' : 'Nog geen account, en er is geen e-mailadres bekend om naartoe uit te nodigen.'
  else if (!account.active) statusText = `Account ${account.email} is gedeactiveerd.`
  else if (account.lastLoginAt) statusText = `Account ${account.email}. Laatst ingelogd op ${formatDate(account.lastLoginAt)}.`
  else if (hasPassword) statusText = `Account ${account.email}. Wachtwoord ingesteld, nog niet ingelogd.`
  else statusText = `Uitgenodigd op ${account.email}. Wacht tot de kandidaat een wachtwoord kiest.`

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <KeyRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">Kandidaatportaal</p>
              <p className="text-sm text-muted-foreground">{statusText}</p>
            </div>
          </div>
          {canInvite && (
            <Button variant="outline" disabled={isPending} onClick={invite}>
              {isPending ? 'Bezig...' : account ? 'Nieuwe link sturen' : 'Account uitnodigen'}
            </Button>
          )}
        </div>

        {result?.error && <p role="alert" className="text-sm text-destructive">{result.error}</p>}

        {result && !result.error && result.link && (
          <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
            <p className="text-sm text-foreground">
              {result.created ? 'Account aangemaakt.' : 'Nieuwe link aangemaakt.'} De uitnodiging is gemaild naar{' '}
              <strong>{result.email}</strong>. Komt die mail niet aan, geef dan deze link door.
              Hij werkt 72 uur en één keer, en wordt alleen nu getoond.
            </p>
            <div className="flex items-center gap-2">
              <input readOnly value={result.link} onFocus={(event) => event.currentTarget.select()} className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-xs" aria-label="Uitnodigingslink" />
              <Button type="button" variant="outline" size="sm" onClick={() => copy(result.link as string)}>
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? 'Gekopieerd' : 'Kopiëren'}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
