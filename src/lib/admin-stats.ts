import { sql } from 'drizzle-orm';
import { cache } from 'react';
import { articles, commentReports, db } from '@/db/client';

/** Counts shared by the owner layout and the overview page: one query set per request. */
export const adminStats = cache(async () => {
  const [byStatus, [reported]] = await Promise.all([
    db.select({ s: articles.status, n: sql<number>`count(*)::int` }).from(articles).groupBy(articles.status),
    db.select({ n: sql<number>`count(distinct ${commentReports.commentId})::int` }).from(commentReports),
  ]);
  const n = (s: string) => byStatus.find((r) => r.s === s)?.n ?? 0;
  return { byStatus, n, pending: n('pending'), reported: reported.n };
});
