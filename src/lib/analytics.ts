import type { BeforeSendEvent } from '@vercel/analytics/next';

const BLOCKED_PREFIXES = ['/owner-zone', '/admin', '/dev', '/_o', '/__404'];
const STRIP_PARAMS = new Set(['neon_auth_session_verifier', 'note', 'code', 'state', 'token']);
const DUMMY_ORIGIN = 'https://lostdocs.invalid';

const matchesPrefix = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

/**
 * Sanitizes Vercel Web Analytics events before transmission:
 * - Drops internal/probed routes as defense-in-depth alongside `(site)` layout scoping.
 * - Strips query parameters on `/search` so search queries are never stored.
 * - Strips auth/session/notice query parameters across all routes.
 */
export function sanitizeAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  let url: URL;
  const isRelative = event.url.startsWith('/');
  try {
    url = isRelative ? new URL(event.url, DUMMY_ORIGIN) : new URL(event.url);
  } catch {
    return null;
  }

  const pathname = url.pathname.toLowerCase();
  if (BLOCKED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))) {
    return null;
  }

  if (matchesPrefix(pathname, '/search')) {
    url.search = '';
  } else {
    for (const key of [...url.searchParams.keys()]) {
      if (STRIP_PARAMS.has(key.toLowerCase())) {
        url.searchParams.delete(key);
      }
    }
  }

  const cleaned = isRelative ? `${url.pathname}${url.search}${url.hash}` : url.toString();
  return { ...event, url: cleaned };
}
