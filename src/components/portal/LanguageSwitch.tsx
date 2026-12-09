'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { PORTAL_LANG_LABELS, type PortalLang } from '@/lib/portal-i18n'
import { setPortalLanguage } from '@/services/portal-language'
import { cn } from '@/lib/utils'

/** NL | EN-schakelaar voor de klantzone; toont alleen de talen die HR voor deze client heeft aangevinkt. */
export function LanguageSwitch({ current, languages, className }: { current: PortalLang; languages: PortalLang[]; className?: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  if (languages.length < 2) return null

  return (
    <div role="group" aria-label="Language" className={cn('inline-flex overflow-hidden rounded-lg border border-black/15 bg-white text-xs font-bold text-[#10150f]', className)}>
      {languages.map((lang) => (
        <button
          key={lang}
          type="button"
          disabled={isPending}
          aria-pressed={lang === current}
          title={PORTAL_LANG_LABELS[lang]}
          onClick={() =>
            startTransition(async () => {
              await setPortalLanguage(lang)
              router.refresh()
            })
          }
          className={cn('px-2.5 py-1.5 uppercase', lang === current ? 'bg-[var(--color-brand-green)] text-white' : 'hover:bg-black/5')}
        >
          {lang}
        </button>
      ))}
    </div>
  )
}
