/**
 * AdminShell.tsx
 * WAT:    Layout voor alle staff-admin-schermen: collapsible sidebar + topbar.
 * WAAROM: `session` komt van `requireSession()` in de server-page — server component,
 *         geen client-side auth-fetch nodig.
 */

import Link from 'next/link'
import { Globe, LogOut } from 'lucide-react'
import { LogoMark } from '@/components/landing/LogoMark'
import { logoSrc } from '@/components/landing/PublicShell'
import { getAccessMap } from '@/lib/access'
import { listAdminNotifications } from '@/services/queries'
import { NotificationDrawer } from '@/components/admin/NotificationDrawer'
import { Button } from '@/components/ui/button'
import { Sidebar } from '@/components/admin/Sidebar'
import { MobileAdminNav } from '@/components/admin/MobileAdminNav'
import { CommandPalette } from '@/components/admin/CommandPalette'
import { ProductTour } from '@/components/tour/ProductTour'
import { getSidebarAutoCollapse, getSidebarCollapsed, getSidebarOpenGroups } from '@/lib/sidebar'
import { logoutAction } from '@/services/auth-actions'
import type { SessionData } from '@/lib/auth'

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Beheerder',
  hr_staff: 'HR-medewerker',
  recruiter: 'Recruiter',
  marketing: 'Marketing',
}

function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

export async function AdminShell({ session, children }: { session: SessionData; children: React.ReactNode }) {
  const access = await getAccessMap(session)
  const [collapsed, openGroups, autoCollapse, notifications] = await Promise.all([
    getSidebarCollapsed(),
    getSidebarOpenGroups(),
    getSidebarAutoCollapse(),
    access.applications === 'none' ? Promise.resolve([]) : listAdminNotifications(session.role),
  ])
  const logo = logoSrc()

  return (
    <div className="flex min-h-screen bg-canvas">
      <div data-tour="admin-sidebar" className="sticky top-0 hidden h-screen self-start lg:flex">
        <Sidebar role={session.role} access={access} initialCollapsed={collapsed} initialOpenGroups={openGroups} initialAutoCollapse={autoCollapse} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-border bg-card px-3 py-3 sm:gap-4 sm:px-6">
          <span data-tour="admin-menu" className="contents"><MobileAdminNav role={session.role} access={access} openGroups={openGroups} autoCollapse={autoCollapse} /></span>
          <Link href="/admin/dashboard" className="hidden shrink-0 items-center gap-3 lg:flex">
            <LogoMark src={logo} size={44} />
            <span className="font-heading text-xl leading-none font-semibold tracking-wide text-foreground">
              PANSA GROUP
              <span className="block text-sm font-normal tracking-wider text-muted-foreground">OF COMPANIES N.V.</span>
            </span>
            <span className="hidden border-l border-border pl-3 text-[11px] leading-tight font-bold tracking-wider text-[var(--color-brand-dark-green)] uppercase xl:block">
              The moving force
              <br />
              of the industries
            </span>
          </Link>
          <div data-tour="admin-search" className="min-w-0 flex-1">
            <CommandPalette role={session.role} access={access} />
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <ProductTour id="admin" />
            <span data-tour="admin-notifications" className="contents">
              <NotificationDrawer items={notifications} />
            </span>
            <span className="hidden h-10 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground md:flex">
              <Globe className="size-4 text-muted-foreground" />
              NL
            </span>
            <Link data-tour="admin-account" href="/admin/settings/account" className="flex items-center gap-3 rounded-xl" title="Mijn account" aria-label="Mijn account">
              <span
                className="flex size-10 items-center justify-center rounded-full bg-[var(--color-brand-deep)] text-sm font-semibold text-white"
                aria-hidden="true"
              >
                {initials(session.fullName)}
              </span>
              <div className="hidden leading-tight sm:block">
                <p className="text-sm font-semibold text-foreground">{session.fullName}</p>
                <p className="text-xs text-muted-foreground">{ROLE_LABELS[session.role] ?? session.role}</p>
              </div>
            </Link>
            <form action={logoutAction.bind(null, '/admin')}>
              <Button type="submit" variant="ghost" size="icon" aria-label="Uitloggen" title="Uitloggen">
                <LogOut className="size-4" />
              </Button>
            </form>
          </div>
        </header>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  )
}
