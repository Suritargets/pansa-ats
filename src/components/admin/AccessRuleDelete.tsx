'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { deleteAccessRule } from '@/services/access-rules'

export function AccessRuleDelete({ profileId, ruleId }: { profileId: string; ruleId: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await deleteAccessRule(profileId, ruleId)
          router.refresh()
        })
      }
    >
      Intrekken
    </Button>
  )
}
