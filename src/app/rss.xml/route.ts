import { getPublished } from '@/lib/articles';
import { SITE } from '@/lib/site';

export const revalidate = 3600;
const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!);

export async function GET() {
  const items = (await getPublished(50)).filter((a) => a.publishedAt).map((a) =>
    `<item><title>${esc(a.title)}</title><link>${SITE.url}/articles/${a.slug}</link><guid>${SITE.url}/articles/${a.slug}</guid><description>${esc(a.summary)}</description><pubDate>${a.publishedAt!.toUTCString()}</pubDate></item>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${SITE.name}</title><link>${SITE.url}</link><description>${esc(SITE.tagline)}</description>${items}</channel></rss>`,
    { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Access-Control-Allow-Origin': '*' } });
}
