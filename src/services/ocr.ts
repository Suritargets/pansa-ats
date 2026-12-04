'use server'

/**
 * ocr.ts
 * WAT:    Leest een foto/scan van een (handgeschreven) ingevuld Pansa-registratieformulier
 *         uit met een AI-vision-model (via Vercel AI Gateway) en zet het om naar
 *         gestructureerde formuliervelden — staff controleert/corrigeert het resultaat
 *         voordat er iets wordt opgeslagen (geen enkel veld wordt automatisch geaccepteerd).
 * WAAROM: Alleen voor de digitize-flow — het publieke sollicitatieformulier blijft
 *         handmatige invoer, dit is puur een hulpmiddel voor staff die papieren
 *         formulieren verwerkt.
 */

import { generateObject } from 'ai'
import { getGlobalAiSettings, isBudgetExhausted, recordAiUsage } from '@/lib/ai-assistant'
import { z } from 'zod'
import { requireSession } from '@/lib/auth'
import { STAFF_ROLES } from '@/lib/roles'
import { SNIFFED_MIME, sniffFile, sniffFileType } from '@/lib/file-sniff'
import { isAllowedDriveHost, resolveDriveShareLink } from '@/lib/drive-link'
import type { ServiceResult } from '@/lib/service-result'

const MAX_SIZE_BYTES = 10 * 1024 * 1024

const ocrSchema = z.object({
  registrationNumber: z.string().optional().describe('Het "REGISTRATIE NR" bovenaan het formulier, indien ingevuld'),
  policeClearanceDate: z.string().optional().describe('"Datum Goed gedrag" in ISO-formaat yyyy-mm-dd indien te bepalen'),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional().describe('ISO-formaat yyyy-mm-dd indien te bepalen, anders leeg laten'),
  birthPlace: z.string().optional(),
  idNumber: z.string().optional(),
  originVillage: z.string().optional(),
  traditionalAuthority: z.string().optional(),
  address: z.string().optional(),
  residence: z.string().optional(),
  district: z.string().optional(),
  maritalStatus: z.enum(['gehuwd', 'ongehuwd', 'concubinaat', 'gescheiden']).optional(),
  gender: z.enum(['man', 'vrouw']).optional(),
  nationality: z.string().optional(),
  religion: z.string().optional(),
  ethnicGroup: z.string().optional(),
  hasJusticeRecord: z.boolean().optional(),
  justiceRecordReason: z.string().optional(),
  hasDriversLicense: z.boolean().optional(),
  driversLicenseCategory: z.string().optional(),
  companyNameGuess: z.string().optional().describe('Naam van het Pansa-bedrijf waarbij gesolliciteerd wordt, indien vermeld'),
  jobCategoryGuess: z.string().optional().describe('De aangevinkte functie op het formulier'),
  coverNote: z.string().optional(),
  education: z
    .array(
      z.object({
        level: z.string().optional(),
        fieldOfStudy: z.string().optional(),
        completed: z.boolean().optional(),
      })
    )
    .optional(),
  priorTrainings: z
    .array(
      z.object({
        kind: z.string().optional(),
        title: z.string().optional(),
        period: z.string().optional(),
        completed: z.boolean().optional(),
      })
    )
    .optional(),
  workHistory: z
    .array(
      z.object({
        period: z.string().optional(),
        company: z.string().optional(),
        role: z.string().optional(),
        salary: z.string().optional(),
        reasonForLeaving: z.string().optional(),
      })
    )
    .optional(),
  workedSimilarCompanyBefore: z.boolean().optional(),
  workedSimilarCompanyDetails: z.string().optional(),
  lastJobDescription: z.string().optional(),
  lastSupervisorName: z.string().optional(),
  lastSupervisorContact: z.string().optional(),
  availabilityDate: z.string().optional(),
  bankAccountNumber: z.string().optional(),
  bankName: z.string().optional(),
})

export type OcrExtractionResult = z.infer<typeof ocrSchema>

const PROMPT = `Je krijgt een foto of scan van een ingevuld Pansa-registratieformulier
(sollicitatie bij CCC H. Pansa & Sons N.V., een manpower/outsourcing-bedrijf in Suriname).
Het formulier kan handgeschreven of getypt zijn.

Lees alle velden zo nauwkeurig mogelijk uit en zet ze om naar het gevraagde schema.
Regels:
- Laat een veld leeg (undefined) als het niet leesbaar of niet ingevuld is — verzin nooit
  een waarde.
- Data in ISO-formaat (yyyy-mm-dd) waar mogelijk; als alleen dag/maand/jaar apart leesbaar
  zijn, zet ze om.
- "Burgerlijke staat" en "geslacht" moeten exact een van de toegestane enum-waarden zijn,
  of leeg als onduidelijk.
- Het formulier heeft een lijst met aan te vinken functies (AC Technician, Baker, ... Tire
  Man, Other) — zet de aangevinkte functie letterlijk over in jobCategoryGuess.
- Werkervaring, opleiding en training zijn tabellen met meerdere rijen — geef elke
  ingevulde rij als apart item terug, sla lege rijen over.`

async function extractFromBytes(bytes: Uint8Array, mediaType: string): Promise<OcrExtractionResult> {
  if (await isBudgetExhausted()) throw new Error('Het maandbudget voor AI is op.')
  const { ocrModel, temperature } = await getGlobalAiSettings()
  const { object, usage, providerMetadata } = await generateObject({
    model: ocrModel,
    temperature,
    schema: ocrSchema,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: PROMPT },
          { type: 'file', data: bytes, mediaType },
        ],
      },
    ],
  })
  await recordAiUsage('ocr', ocrModel, usage, providerMetadata)
  return object
}

/**
 * Uploadt een scan/foto en geeft de door AI geëxtraheerde velden terug. Alleen voor staff —
 * het resultaat wordt altijd eerst in het formulier getoond ter controle, nooit direct
 * opgeslagen.
 */
export async function extractRegistrationForm(file: File): Promise<ServiceResult<OcrExtractionResult>> {
  try {
    await requireSession([...STAFF_ROLES])

    if (file.size > MAX_SIZE_BYTES) {
      return { success: false, error: 'Bestand is te groot (max 10MB).' }
    }
    const sniffed = await sniffFile(file)
    if (!sniffed) {
      return { success: false, error: 'Upload een JPG, PNG, WEBP of PDF van het formulier.' }
    }

    const bytes = new Uint8Array(await file.arrayBuffer())
    return { success: true, data: await extractFromBytes(bytes, SNIFFED_MIME[sniffed]) }
  } catch (error) {
    console.error('[ocr.extractRegistrationForm]', error)
    return { success: false, error: 'Kon het formulier niet automatisch uitlezen. Vul handmatig in.' }
  }
}

/**
 * Leest een response-body in terwijl het binnenkomt en breekt direct af zodra de limiet
 * wordt overschreden — i.p.v. `response.arrayBuffer()`, dat de hele body eerst volledig in
 * het geheugen zou bufferen voordat de grootte gecontroleerd kan worden (een toegestane host
 * die een enorme respons teruggeeft zou anders ongelimiteerd geheugen kunnen laten opslaan).
 */
async function readBodyWithLimit(response: Response, maxBytes: number): Promise<Uint8Array> {
  const contentLength = response.headers.get('content-length')
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new Error('TOO_LARGE')
  }

  const reader = response.body?.getReader()
  if (!reader) {
    const buffer = await response.arrayBuffer()
    if (buffer.byteLength > maxBytes) throw new Error('TOO_LARGE')
    return new Uint8Array(buffer)
  }

  const chunks: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > maxBytes) {
      await reader.cancel()
      throw new Error('TOO_LARGE')
    }
    chunks.push(value)
  }

  const result = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    result.set(chunk, offset)
    offset += chunk.byteLength
  }
  return result
}

const MAX_REDIRECTS = 3

/**
 * Haalt een URL op zonder de fetch-redirects automatisch te laten volgen — elke hop
 * (inclusief de eerste) wordt tegen de Drive-hostname-allowlist gevalideerd voordat hij
 * gevolgd wordt. Voorkomt dat een toegestane Drive-link naar een intern/willekeurig adres
 * kan doorverwijzen (SSRF via open redirect).
 */
async function fetchAllowedUrl(url: string): Promise<Response> {
  let currentUrl = url

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!isAllowedDriveHost(currentUrl)) {
      throw new Error('Alleen publiek gedeelde Google Drive-links worden ondersteund.')
    }

    const response = await fetch(currentUrl, { redirect: 'manual', signal: AbortSignal.timeout(20000) })

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location')
      if (!location) throw new Error('Kon de link niet volgen.')
      currentUrl = new URL(location, currentUrl).toString()
      continue
    }

    return response
  }

  throw new Error('Te veel doorverwijzingen.')
}

/**
 * Zelfde als `extractRegistrationForm`, maar haalt het bestand op vanaf een publiek gedeelde
 * Google Drive-link i.p.v. een browser-upload — voor de bulk-digitaliseren-flow.
 */
export async function extractRegistrationFormFromUrl(url: string): Promise<ServiceResult<OcrExtractionResult>> {
  try {
    await requireSession([...STAFF_ROLES])

    if (!isAllowedDriveHost(url)) {
      return { success: false, error: 'Alleen publiek gedeelde Google Drive-links worden ondersteund (https).' }
    }

    const resolvedUrl = resolveDriveShareLink(url)

    let response: Response
    try {
      response = await fetchAllowedUrl(resolvedUrl)
    } catch {
      return { success: false, error: 'Kon het bestand niet ophalen. Controleer of de link publiek deelbaar is.' }
    }
    if (!response.ok) {
      return { success: false, error: 'Kon het bestand niet ophalen. Controleer of de link publiek deelbaar is.' }
    }

    let bytes: Uint8Array
    try {
      bytes = await readBodyWithLimit(response, MAX_SIZE_BYTES)
    } catch {
      return { success: false, error: 'Bestand is te groot (max 10MB).' }
    }
    // Het content-type van een externe server zegt niets zeker: bepaal het type uit de inhoud.
    const sniffed = sniffFileType(bytes)
    if (!sniffed) {
      return { success: false, error: 'De link wijst niet naar een JPG, PNG, WEBP of PDF.' }
    }

    return { success: true, data: await extractFromBytes(bytes, SNIFFED_MIME[sniffed]) }
  } catch (error) {
    console.error('[ocr.extractRegistrationFormFromUrl]', error)
    return { success: false, error: 'Kon het formulier niet automatisch uitlezen vanaf de link. Vul handmatig in.' }
  }
}
