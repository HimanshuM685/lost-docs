import { and, eq, gt, sql } from 'drizzle-orm';
import { db, rateEvents } from '@/db/client';

/** Counts events in a sliding window; records one if allowed. */
export async function allow(subject: string, key: string, max: number, windowSec: number) {
  const since = new Date(Date.now() - windowSec * 1000);
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(rateEvents)
    .where(and(eq(rateEvents.subject, subject), eq(rateEvents.key, key), gt(rateEvents.at, since)));
  if (r.n >= max) return false;
  await db.insert(rateEvents).values({ subject, key });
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
