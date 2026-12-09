import 'server-only'

/**
 * llms.ts
 * WAT:    Bouwt llms.txt (korte index) en llms-full.txt (volledige vacatureteksten) voor AI-assistenten.
 * WAAROM: Schone markdown zonder navigatie, zodat taalmodellen de vacatures goed kunnen lezen en citeren.
 *         Klantnamen en persoonsgegevens komen er nooit in.
 */

import { listPublicVacancies, type PublicVacancy } from '@/services/public'
import { siteUrl, SITE_NAME } from '@/lib/seo'

const header = (base: string) => `# ${SITE_NAME} — CCC H. Pansa & Sons N.V.

> Pansa Group is een manpower- en outsourcingbedrijf in Suriname. Wij werven, selecteren en plaatsen personeel bij bedrijven in onder meer mijnbouw, industrie en techniek. Kandidaten solliciteren online; bedrijven vragen personeel aan.

- Solliciteren: ${base}/apply
- Personeel aanvragen: ${base}/request-staffing
- Vacatures: ${base}/vacatures
- Talentenpool (aantallen): ${base}/talentenpool
- Trainingen: ${base}/trainingen
`

const url = (base: string, v: PublicVacancy) => `${base}/vacatures/${v.slug ?? v.id}`

export async function buildLlmsTxt(): Promise<string> {
  const base = siteUrl()
  const vacancies = (await listPublicVacancies()).filter((v) => !v.noindex)
  const lines = vacancies.map((v) => `- [${v.title}](${url(base, v)}): ${v.branche}, ${v.place}${v.closingDate ? `, tot ${v.closingDate}` : ''}`)
  return `${header(base)}
## Openstaande vacatures

${lines.join('\n') || '_Er zijn nu geen openstaande vacatures._'}

## Volledige tekst

- [llms-full.txt](${base}/llms-full.txt): alle vacatures met volledige omschrijving
`
}

export async function buildLlmsFullTxt(): Promise<string> {
  const base = siteUrl()
  const vacancies = (await listPublicVacancies()).filter((v) => !v.noindex)
  const blocks = vacancies.map((v) =>
    [
      `## ${v.title}`,
      `URL: ${url(base, v)}`,
      `Sector: ${v.branche} · Locatie: ${v.place} · Aantal plekken: ${v.quantity} · Type: ${v.employmentType}`,
      `Geplaatst: ${(v.publishFrom ? new Date(v.publishFrom) : v.createdAt).toISOString().slice(0, 10)}${v.closingDate ? ` · Reageren tot: ${v.closingDate}` : ''}`,
      v.description ? `\n${v.description}` : '',
      v.requirementsText || v.requirements.length > 0
        ? `\n### Eisen\n${[v.requirementsText ?? '', ...v.requirements.map((r) => `- ${r.category}: ${r.requirement}`)].filter(Boolean).join('\n')}`
        : '',
      v.offer ? `\n### Wat wij bieden\n${v.offer}` : '',
      v.keywords ? `\nZoekwoorden: ${v.keywords}` : '',
    ]
      .filter(Boolean)
      .join('\n')
  )
  return `${header(base)}\n${blocks.join('\n\n---\n\n') || '_Er zijn nu geen openstaande vacatures._'}\n`
}
