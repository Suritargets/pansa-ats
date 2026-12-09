import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/seo'

// Publieke pagina's mogen door zoekmachines én AI-crawlers gelezen worden; het beheer en de portalen niet.
const PRIVATE = ['/admin', '/client/', '/candidate/', '/api/', '/embed/', '/wachtwoord-instellen/', '/wachtwoord-vergeten']
const AI_CRAWLERS = ['GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'CCBot']

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl()
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: ['/', '/llms.txt', '/llms-full.txt'], disallow: PRIVATE },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}
