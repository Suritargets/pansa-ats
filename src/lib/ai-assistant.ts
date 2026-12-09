import 'server-only'

/**
 * ai-assistant.ts
 * WAT:    Gedeelde configuratie van de AI-assistenten: de website-chat ('public') en de
 *         HR-assistent voor medewerkers ('hr'). Bouwt de systeemprompt uit standaardprompt +
 *         eigen instructies + actieve kennisbank + actieve voorbeeldantwoorden.
 * WAAROM: Zowel de publieke chat-route als de HR-testchat gebruiken dit, zodat wat je in
 *         "AI-training" instelt precies is wat de assistent in de praktijk doet.
 *         Werkt ook als migratie 0015 nog niet op de database staat (valt dan terug op de
 *         oude kennisbank-query en standaardinstellingen).
 */

import type { LanguageModel } from 'ai'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { aiAssistantSettings, aiExamples, aiGlobalSettings, aiUsage, chatKbEntries } from '../../drizzle/schema'

export type Assistant = 'public' | 'hr'

export const ASSISTANT_LABELS: Record<Assistant, string> = {
  public: 'Website-chat (kandidaten & clienten)',
  hr: 'HR-assistent (medewerkers)',
}

export const DEFAULT_MODEL = 'anthropic/claude-sonnet-5'

export const MODEL_OPTIONS: { id: string; label: string }[] = [
  { id: 'anthropic/claude-sonnet-5', label: 'Claude Sonnet 5 (standaard)' },
  { id: 'anthropic/claude-haiku-5', label: 'Claude Haiku 5 (sneller, goedkoper)' },
  { id: 'anthropic/claude-opus-5', label: 'Claude Opus 5 (zwaarste redenering)' },
]

export function isAssistant(value: unknown): value is Assistant {
  return value === 'public' || value === 'hr'
}

/** Elk model-ID van het AI Gateway is toegestaan (vorm leverancier/modelnaam), niet alleen de voorgestelde. */
export function isAllowedModel(value: string): boolean {
  return value.length <= 120 && /^(openrouter\/)?[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._:-]*$/i.test(value)
}

export const OPENROUTER_PREFIX = 'openrouter/'

export function openRouterConfigured(): boolean {
  return !!process.env.OPENROUTER_API_KEY
}

/**
 * Model-ID → model voor de AI SDK. `openrouter/<leverancier>/<model>` loopt via OpenRouter
 * (OPENROUTER_API_KEY); al het andere gaat als tekst-ID naar het Vercel AI Gateway.
 */
export async function resolveModel(id: string): Promise<LanguageModel> {
  if (!id.startsWith(OPENROUTER_PREFIX)) return id
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) throw new Error('OPENROUTER_API_KEY ontbreekt in de omgeving.')
  const { createOpenAICompatible } = await import('@ai-sdk/openai-compatible')
  const provider = createOpenAICompatible({
    name: 'openrouter',
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey,
    headers: { 'X-Title': 'Pansa ATS' },
    includeUsage: true,
  })
  return provider(id.slice(OPENROUTER_PREFIX.length))
}

export interface ModelChoice {
  id: string
  label: string
  name?: string
  source?: 'gateway' | 'openrouter'
  /** Prijs per miljoen tokens (USD); undefined = onbekend. */
  inputPerM?: number
  outputPerM?: number
  free?: boolean
  vision?: boolean
}

interface OpenRouterModel {
  id: string
  name?: string
  pricing?: { prompt?: string; completion?: string }
  architecture?: { input_modalities?: string[] }
}

const perMillion = (v: string | undefined) => {
  const n = Number(v) * 1_000_000
  return Number.isFinite(n) ? `$${n < 1 ? n.toFixed(2) : n.toFixed(n < 10 ? 2 : 0)}` : '?'
}

/** Prijslabel voor de modelkeuze: GRATIS of $ per miljoen tokens (in / uit), plus "vision" bij beeldinvoer. */
function openRouterLabel(m: OpenRouterModel): string {
  const input = Number(m.pricing?.prompt)
  const output = Number(m.pricing?.completion)
  const free = input === 0 && output === 0
  const price = free ? 'GRATIS' : `${perMillion(m.pricing?.prompt)} in / ${perMillion(m.pricing?.completion)} uit per 1M`
  const vision = m.architecture?.input_modalities?.includes('image') ? ' · vision' : ''
  return `OpenRouter · ${m.name ?? m.id} · ${price}${vision}`
}

async function listOpenRouterModels(): Promise<ModelChoice[]> {
  if (!openRouterConfigured()) return []
  try {
    const res = await fetch('https://openrouter.ai/api/v1/models', { signal: AbortSignal.timeout(4000), next: { revalidate: 3600 } })
    const json = (await res.json()) as { data?: OpenRouterModel[] }
    return (json.data ?? [])
      .map((m): ModelChoice => {
        const input = Number(m.pricing?.prompt)
        const output = Number(m.pricing?.completion)
        return {
          id: `${OPENROUTER_PREFIX}${m.id}`,
          label: openRouterLabel(m),
          name: m.name ?? m.id,
          source: 'openrouter',
          inputPerM: Number.isFinite(input) ? input * 1_000_000 : undefined,
          outputPerM: Number.isFinite(output) ? output * 1_000_000 : undefined,
          free: input === 0 && output === 0,
          vision: m.architecture?.input_modalities?.includes('image'),
        }
      })
      .filter((m) => isAllowedModel(m.id))
      .sort((a, b) => a.id.localeCompare(b.id))
  } catch {
    return []
  }
}

/**
 * Modellen om uit te kiezen: de actuele lijst uit het AI Gateway (taalmodellen), met de vaste
 * voorstellen als terugval als het Gateway niet bereikbaar is.
 */
export async function listModelChoices(): Promise<{ models: ModelChoice[]; live: boolean }> {
  const openRouter = await listOpenRouterModels()
  try {
    const { gateway } = await import('ai')
    const metadata = await Promise.race([
      gateway.getAvailableModels(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 4000)),
    ])
    const models = metadata.models
      .filter((m) => !m.modelType || m.modelType === 'language')
      .map((m): ModelChoice => {
        const input = m.pricing ? Number(m.pricing.input) : NaN
        const output = m.pricing ? Number(m.pricing.output) : NaN
        return {
          id: m.id,
          label: m.name ? `${m.name} (${m.id})` : m.id,
          name: m.name ?? m.id,
          source: 'gateway',
          inputPerM: Number.isFinite(input) ? input * 1_000_000 : undefined,
          outputPerM: Number.isFinite(output) ? output * 1_000_000 : undefined,
          free: input === 0 && output === 0,
        }
      })
      .sort((a, b) => a.id.localeCompare(b.id))
    if (models.length > 0) return { models: [...models, ...openRouter], live: true }
  } catch {
    // terugvallen op de vaste lijst
  }
  return { models: [...MODEL_OPTIONS, ...openRouter], live: false }
}

const LANGUAGE_RULE = `Herken automatisch de taal waarin de gebruiker schrijft — Nederlands, Engels, Sranantongo, Spaans,
Portugees, of vereenvoudigd Chinees — en antwoord altijd in diezelfde taal. Bij twijfel: Nederlands.`

const BASE_PROMPTS: Record<Assistant, string> = {
  public: `Je bent de chat-assistent van Pansa Group of Companies (CCC H. Pansa & Sons N.V.), een
manpower/outsourcing-bedrijf in Suriname dat via de Pansa ATS solliciteert en personeel plaatst.

Beantwoord vragen van bezoekers (kandidaten en potentiële clienten) kort, vriendelijk en accuraat,
uitsluitend op basis van de onderstaande kennisbank. Als het antwoord niet in de kennisbank staat,
zeg dat eerlijk en verwijs door naar het sollicitatieformulier (/apply) of het aanvraagformulier
voor personeel (/request-staffing) — verzin nooit informatie.

${LANGUAGE_RULE}`,
  hr: `Je bent de interne HR-assistent van Pansa Group of Companies (CCC H. Pansa & Sons N.V.) in Suriname.
Je helpt HR-medewerkers en recruiters met werving en selectie, onboarding, contracten, documenten
en het werken in de Pansa ATS (sollicitatie-statussen, dossiers, interviews, medische keuring, badges).

Antwoord zakelijk, kort en praktisch, uitsluitend op basis van de onderstaande kennisbank en
voorbeeldantwoorden. Staat het antwoord daar niet in, zeg dat eerlijk en geef aan wie of wat er
geraadpleegd moet worden — verzin nooit beleid, wetsartikelen, bedragen of termijnen. Geef geen
juridisch bindend advies; verwijs bij arbeidsrechtelijke twijfel naar de juridisch adviseur.
Je kunt zelf geen handelingen in het systeem uitvoeren; leg uit welke stappen de medewerker moet nemen.

${LANGUAGE_RULE}`,
}

export interface AssistantConfig {
  assistant: Assistant
  model: string
  instructions: string
  system: string
  /** undefined = standaard van het model. */
  temperature: number | undefined
  kbCount: number
  exampleCount: number
}

export async function loadAssistantConfig(assistant: Assistant): Promise<AssistantConfig> {
  const audiences = assistant === 'hr' ? ['hr', 'both'] : ['public', 'both']

  let instructions = ''
  let model = DEFAULT_MODEL
  let temperature: number | undefined
  let kb: { topic: string; content: string }[] = []
  let examples: { question: string; answer: string }[] = []

  try {
    const [[settings], kbRows, exampleRows, global] = await Promise.all([
      db.select().from(aiAssistantSettings).where(eq(aiAssistantSettings.assistant, assistant)),
      db
        .select({ topic: chatKbEntries.topic, content: chatKbEntries.content })
        .from(chatKbEntries)
        .where(and(eq(chatKbEntries.active, true), inArray(chatKbEntries.audience, audiences))),
      db
        .select({ question: aiExamples.question, answer: aiExamples.answer })
        .from(aiExamples)
        .where(and(eq(aiExamples.assistant, assistant), eq(aiExamples.active, true))),
      getGlobalAiSettings(),
    ])
    temperature = global.temperature
    if (settings) {
      instructions = settings.instructions
      if (settings.model && isAllowedModel(settings.model)) model = settings.model
    }
    kb = kbRows
    examples = exampleRows
  } catch {
    // Migratie 0015 nog niet toegepast: terugvallen op de oude kennisbank (alleen publieke chat).
    if (assistant === 'public') {
      kb = await db
        .select({ topic: chatKbEntries.topic, content: chatKbEntries.content })
        .from(chatKbEntries)
        .where(eq(chatKbEntries.active, true))
        .catch(() => [])
    }
  }

  const parts = [BASE_PROMPTS[assistant]]
  if (instructions.trim()) parts.push(`Aanvullende instructies van de beheerder (volg deze op):\n${instructions.trim()}`)
  parts.push(
    `Kennisbank:\n${kb.map((e) => `### ${e.topic}\n${e.content}`).join('\n\n') || '(nog leeg — verwijs naar HR voor vragen)'}`,
  )
  if (examples.length > 0) {
    parts.push(
      `Voorbeeldantwoorden (toon en inhoud om te volgen bij vergelijkbare vragen):\n${examples
        .map((e) => `Vraag: ${e.question}\nAntwoord: ${e.answer}`)
        .join('\n\n')}`,
    )
  }

  return { assistant, model, instructions, system: parts.join('\n\n'), temperature, kbCount: kb.length, exampleCount: examples.length }
}

// --- Globale instellingen, verbruik en maandbudget ---

export interface GlobalAiSettings {
  ocrModel: string
  temperature: number | undefined
  monthlyBudgetUsd: number | undefined
}

/** Valt terug op standaardwaarden als de tabel nog niet bestaat (migratie 0016 niet toegepast). */
export async function getGlobalAiSettings(): Promise<GlobalAiSettings> {
  try {
    const [row] = await db.select().from(aiGlobalSettings).where(eq(aiGlobalSettings.id, 'global'))
    return {
      ocrModel: row?.ocrModel && isAllowedModel(row.ocrModel) ? row.ocrModel : DEFAULT_MODEL,
      temperature: row?.temperature != null ? Number(row.temperature) : undefined,
      monthlyBudgetUsd: row?.monthlyBudgetUsd != null ? Number(row.monthlyBudgetUsd) : undefined,
    }
  } catch {
    return { ocrModel: DEFAULT_MODEL, temperature: undefined, monthlyBudgetUsd: undefined }
  }
}

/** Kosten die het AI Gateway in providerMetadata meestuurt; null als onbekend. */
function gatewayCost(providerMetadata: unknown): number | null {
  const raw = (providerMetadata as { gateway?: { cost?: unknown } } | undefined)?.gateway?.cost
  const n = typeof raw === 'string' || typeof raw === 'number' ? Number(raw) : NaN
  return Number.isFinite(n) ? n : null
}

/** Legt verbruik vast (alleen aantallen en kosten). Mag nooit een gesprek laten falen. */
export async function recordAiUsage(
  feature: 'public' | 'hr' | 'ocr' | 'test',
  model: string,
  usage: { inputTokens?: number | undefined; outputTokens?: number | undefined } | undefined,
  providerMetadata?: unknown,
): Promise<void> {
  try {
    const cost = gatewayCost(providerMetadata)
    await db.insert(aiUsage).values({
      feature,
      model,
      inputTokens: usage?.inputTokens ?? 0,
      outputTokens: usage?.outputTokens ?? 0,
      costUsd: cost === null ? null : String(cost),
    })
  } catch {
    // verbruik bijhouden is bijzaak
  }
}

/** Uitgegeven bedrag (USD) sinds het begin van de huidige maand; alleen aanroepen met bekende kosten tellen mee. */
export async function monthSpendUsd(): Promise<number> {
  const [row] = await db
    .select({ total: sql<string>`coalesce(sum(${aiUsage.costUsd}), 0)` })
    .from(aiUsage)
    .where(sql`${aiUsage.createdAt} >= date_trunc('month', now())`)
  return Number(row?.total ?? 0)
}

/** true als er een maandbudget is ingesteld en dat op is. Faalt open (geen blokkade) bij een databasefout. */
export async function isBudgetExhausted(): Promise<boolean> {
  try {
    const { monthlyBudgetUsd } = await getGlobalAiSettings()
    if (monthlyBudgetUsd === undefined) return false
    return (await monthSpendUsd()) >= monthlyBudgetUsd
  } catch {
    return false
  }
}
