import { eq } from 'drizzle-orm';
import { articles, auditLog, bookmarks, commentReports, comments, db, profiles, reactions } from '@/db/client';
import { allow } from '@/lib/ratelimit';
import { audit, getUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** POST, not GET: it spends a rate-limit slot and writes an audit row, so a cross-site link must not trigger it. Data export for the signed-in user only. Everything is filtered by the session user id. */
export async function POST() {
  const headers = { 'Cache-Control': 'private, no-store' };
  const u = await getUser();
  if (!u) return Response.json({ error: 'unauthorized' }, { status: 401, headers });
  if (!(await allow(u.id, 'account_export', 5, 3600))) return Response.json({ error: 'rate_limited' }, { status: 429, headers });
  const [profile, myArticles, myComments, myReactions, myBookmarks, myAudit, myReports] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, u.id)),
    db.select().from(articles).where(eq(articles.authorId, u.id)),
    db.select().from(comments).where(eq(comments.userId, u.id)),
    db.select().from(reactions).where(eq(reactions.userId, u.id)),
    db.select().from(bookmarks).where(eq(bookmarks.userId, u.id)),
    db.select({ action: auditLog.action, target: auditLog.target, ip: auditLog.ip, at: auditLog.at }).from(auditLog).where(eq(auditLog.userId, u.id)),
    db.select().from(commentReports).where(eq(commentReports.userId, u.id)),
  ]);
  await audit('account_export', 'self', u.id);
  const data = { exportedAt: new Date().toISOString(), account: { id: u.id, email: u.email }, profile: profile[0] ?? null,
    articles: myArticles.map(({ search: _s, aiReview: _a, ...a }) => a), comments: myComments, reactions: myReactions, bookmarks: myBookmarks, commentReports: myReports, activity: myAudit };
  return new Response(JSON.stringify(data, null, 2), {
    headers: { ...headers, 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="my-data.json"' },
  });
}
