import { and, eq, gt, sql } from 'drizzle-orm';
import { db, rateEvents } from '@/db/client';

/** Count and insert in one round trip. Returns a row only when the event was allowed and recorded. */
const allowSql = (subject: string, key: string, max: number, windowSec: number) => sql`
  insert into rate_events (subject, key) select ${subject}::text, ${key}::text
  where (select count(*) from rate_events where subject = ${subject}::text and key = ${key}::text and at > now() - make_interval(secs => ${windowSec}::int)) < ${max}::int
  returning id`;

/** Counts events in a sliding window; records one if allowed. */
export async function allow(subject: string, key: string, max: number, windowSec: number) {
  const r = await db.execute(allowSql(subject, key, max, windowSec));
  if (!r.rows.length) return false;
  if (Math.random() < 0.02) await db.delete(rateEvents).where(sql`${rateEvents.at} < now() - interval '2 days'`);
  return true;
}

export type Limit = { subject: string; key: string; max: number; windowSec: number };

/** True when every limit still has room. Records nothing. */
export async function canUse(limits: Limit[]) {
  for (const l of limits) {
    const since = new Date(Date.now() - l.windowSec * 1000);
    const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(rateEvents)
      .where(and(eq(rateEvents.subject, l.subject), eq(rateEvents.key, l.key), gt(rateEvents.at, since)));
    if (r.n >= l.max) return false;
  }
  return true;
}

export async function recordUse(limits: Limit[]) {
  if (limits.length) await db.insert(rateEvents).values(limits.map((l) => ({ subject: l.subject, key: l.key })));
}
