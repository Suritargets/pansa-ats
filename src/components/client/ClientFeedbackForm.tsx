'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { submitClientFeedback } from '@/services/client-portal'
import { portalT, type PortalLang } from '@/lib/portal-i18n'

export function ClientFeedbackForm({ applicationId, initialFeedback, lang }: { applicationId: string; initialFeedback: string; lang: PortalLang }) {
  const t = portalT(lang)
  const router = useRouter()
  const [feedback, setFeedback] = useState(initialFeedback)
  const [isPending, startTransition] = useTransition()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      await submitClientFeedback(applicationId, feedback)
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <Textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder={t.feedbackPlaceholder} />
      <Button type="submit" disabled={isPending}>
        {isPending ? t.busy : t.feedbackSave}
      </Button>
    </form>
  )
}
