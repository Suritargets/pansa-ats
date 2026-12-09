import { buildLlmsFullTxt } from '@/lib/llms'

export const dynamic = 'force-dynamic'

export async function GET() {
  return new Response(await buildLlmsFullTxt(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  })
}
