/**
 * Client IP for the audit log and rate limits.
 * On Vercel the platform sets x-vercel-forwarded-for itself, so a client cannot forge it.
 * Elsewhere x-real-ip and the first x-forwarded-for hop are client-controllable; only the last hop (added by our nearest proxy) is trusted.
 */
export function pickIp(h: { get(name: string): string | null }, onVercel: boolean): string | null {
  if (onVercel) { const v = h.get('x-vercel-forwarded-for')?.split(',')[0].trim(); if (v) return v; }
  return h.get('x-forwarded-for')?.split(',').map((x) => x.trim()).filter(Boolean).at(-1) ?? null;
}
