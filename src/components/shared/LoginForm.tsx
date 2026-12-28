'use client'

import { useActionState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import Link from 'next/link'
import { loginAction } from '@/services/auth-actions'

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, { error: null })

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Wachtwoord</Label>
        <Input id="password" name="password" type="password" required autoComplete="current-password" />
      </div>
      {state.needsCode && (
        <div className="space-y-1.5">
          <Label htmlFor="code">Code uit je authenticator-app</Label>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            placeholder="123456 of herstelcode"
          />
          <p className="text-xs text-muted-foreground">Geen toegang tot je app? Gebruik een van je herstelcodes (xxxx-xxxx).</p>
        </div>
      )}
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" variant="tech" disabled={pending} className="h-11 w-full">
        {pending ? 'Bezig...' : state.needsCode ? 'Bevestigen' : 'Inloggen'}
      </Button>
      <p className="text-center text-sm">
        <Link href="/wachtwoord-vergeten" className="text-muted-foreground underline-offset-4 hover:underline">
          Wachtwoord vergeten?
        </Link>
      </p>
    </form>
  )
}
