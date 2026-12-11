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
