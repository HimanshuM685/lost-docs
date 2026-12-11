const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'always' });
const abs = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "3 hours ago" under 7 days, otherwise "11 Dec 2026". `now` is injectable for tests. */
export function timeAgo(d: Date | null, now = Date.now()) {
  if (!d) return '';
  const s = Math.max(0, Math.round((now - d.getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return rtf.format(-Math.floor(s / 60), 'minute');
  if (s < 86400) return rtf.format(-Math.floor(s / 3600), 'hour');
  if (s < 7 * 86400) return rtf.format(-Math.floor(s / 86400), 'day');
  return abs(d);
}
