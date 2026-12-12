/**
 * api/chat/route.ts
 * WAT:    Backend voor de chat-widget — publiek, geen sessie nodig (draait in de embed-iframe
 *         op externe websites). Beantwoordt vragen op basis van de actieve kennisbank-items
 *         (eenvoudige keyword-RAG: alle actieve items gaan als context mee, geen vector-DB).
 * WAAROM: Geen aparte flow-builder/intent-herkenning in deze v1 — puur een KB-gegronde
 *         Q&A-chat die automatisch in de taal van de bezoeker antwoordt.
 */

import { streamText } from 'ai'
import { clientIpFromForwardedFor } from '@/lib/login-throttle'
import { isBudgetExhausted, loadAssistantConfig, recordAiUsage, resolveModel } from '@/lib/ai-assistant'

const MAX_MESSAGES = 20
const MAX_CONTENT_LENGTH = 2000
// Rem per IP (best effort: per serverinstantie, genoeg om één bezoeker het budget niet te laten leegtrekken).
const RATE_WINDOW_MS = 60_000
const RATE_MAX_REQUESTS = 15
const hits = new Map<string, number[]>()

function isRateLimited(ip: string | null): boolean {
  if (!ip) return false
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) for (const [key, times] of hits) if (now - times[times.length - 1] > RATE_WINDOW_MS) hits.delete(key)
  return recent.length > RATE_MAX_REQUESTS
}

/** Houdt alleen user/assistant-berichten met tekst over, afgekapt; een bezoeker kan zo geen system-bericht meesturen. */
function sanitizeMessages(raw: unknown): { role: 'user' | 'assistant'; content: string }[] {
  if (!Array.isArray(raw)) return []
  return raw
    .slice(-MAX_MESSAGES)
    .filter(
      (m): m is { role: 'user' | 'assistant'; content: string } =>
        (m?.role === 'user' || m?.role === 'assistant') && typeof m?.content === 'string' && m.content.trim().length > 0
    )
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CONTENT_LENGTH) }))
}

export async function POST(request: Request) {
  if (isRateLimited(clientIpFromForwardedFor(request.headers.get('x-forwarded-for')))) {
    return new Response('Te veel berichten. Probeer het over een minuut opnieuw.', { status: 429 })
  }

  const body = await request.json().catch(() => null)
  const messages = sanitizeMessages(body?.messages)

  if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
    return new Response('Ongeldig verzoek.', { status: 400 })
  }

  // Prompt, model, kennisbank en voorbeelden komen uit "AI-training" (admin/settings/chat-kb).
  if (await isBudgetExhausted()) return new Response('De chat is tijdelijk niet beschikbaar.', { status: 503 })
  const config = await loadAssistantConfig('public')

  const result = streamText({
    model: await resolveModel(config.model),
    system: config.system,
    temperature: config.temperature,
    messages,
    // Alleen aantallen en kosten worden bewaard, nooit de vragen of antwoorden van bezoekers.
    onFinish: ({ usage, providerMetadata }) => recordAiUsage('public', config.model, usage, providerMetadata),
  })

  return result.toTextStreamResponse()
}
