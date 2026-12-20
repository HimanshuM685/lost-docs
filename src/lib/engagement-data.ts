import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { articles, bookmarks, commentReports, comments, db, profiles, reactions } from '@/db/client';
import { toThread, withMe, type Engagement, type MeData, type PublicData } from './engagement-types';

export const isPublished = async (id: number) =>
  (await db.select({ id: articles.id }).from(articles).where(and(eq(articles.id, id), eq(articles.status, 'published'))).limit(1)).length > 0;

/** Comments and counts (comments of accounts being deleted are left out): identical for every reader. Three independent queries, run together. */
export async function loadPublic(articleId: number): Promise<PublicData> {
  const [[counts], [art], rows] = await Promise.all([
    db.select({
      likes: sql<number>`count(*) filter (where ${reactions.value} = 1)::int`,
      dislikes: sql<number>`count(*) filter (where ${reactions.value} = -1)::int`,
    }).from(reactions).where(eq(reactions.articleId, articleId)),
    db.select({ authorId: articles.authorId, isOwnerPost: articles.isOwnerPost }).from(articles).where(eq(articles.id, articleId)),
    db.select({
      id: comments.id, parentId: comments.parentId, userId: comments.userId, createdAt: comments.createdAt, body: comments.body,
      name: sql<string | null>`coalesce(${profiles.displayName}, ${profiles.name})`, username: profiles.username, image: profiles.image, email: profiles.email,
    }).from(comments).leftJoin(profiles, eq(profiles.userId, comments.userId))
      .where(and(eq(comments.articleId, articleId), eq(comments.status, 'visible'), isNull(profiles.deleteAfter))).orderBy(asc(comments.createdAt)).limit(300),
  ]);
  return { likes: counts?.likes ?? 0, dislikes: counts?.dislikes ?? 0, total: rows.length, comments: toThread(rows, art, process.env.OWNER_EMAIL) };
}

/** The reader's own reaction, bookmark and reports, scoped to this article. */
export async function loadMine(articleId: number, userId?: string | null): Promise<MeData> {
  if (!userId) return { userId: null, mine: 0, bookmarked: false, reportedIds: [] };
  const [[r], [b], reps] = await Promise.all([
    db.select({ v: reactions.value }).from(reactions).where(and(eq(reactions.articleId, articleId), eq(reactions.userId, userId))),
    db.select({ a: bookmarks.articleId }).from(bookmarks).where(and(eq(bookmarks.articleId, articleId), eq(bookmarks.userId, userId))),
    db.select({ id: commentReports.commentId }).from(commentReports).innerJoin(comments, eq(comments.id, commentReports.commentId))
      .where(and(eq(commentReports.userId, userId), eq(comments.articleId, articleId))),
  ]);
  return { userId, mine: (r?.v ?? 0) as -1 | 0 | 1, bookmarked: !!b, reportedIds: reps.map((x) => x.id) };
}

/** Full state returned by every mutation, so the client can replace its copy in one step. */
export async function engagementFor(articleId: number, userId?: string | null, error?: string): Promise<Engagement> {
  const [p, m] = await Promise.all([loadPublic(articleId), loadMine(articleId, userId)]);
  return withMe(p, m, error);
}
