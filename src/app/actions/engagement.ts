'use server';
import { and, asc, eq, sql } from 'drizzle-orm';
import { articles, bookmarks, commentReports, comments, db, profiles, reactions } from '@/db/client';
import { allow } from '@/lib/ratelimit';
import { audit, userOrNull } from '@/lib/session';
import { buildThread, REPORT_REASONS, shouldAutoHide } from '@/lib/thread';
import { commentInput } from '@/lib/validate';

export type Reply = { id: number; userId: string; name: string; image: string | null; body: string; at: string; mine: boolean; badge: 'owner' | 'author' | null; reported: boolean };
export type Thread = Reply & { replies: Reply[] };
export type Engagement = {
  signedIn: boolean; likes: number; dislikes: number; mine: -1 | 0 | 1; bookmarked: boolean;
  total: number; comments: Thread[]; error?: string;
};

const published = async (id: number) => (await db.select({ id: articles.id }).from(articles).where(and(eq(articles.id, id), eq(articles.status, 'published'))))[0];
const ownerEmail = () => process.env.OWNER_EMAIL?.trim().toLowerCase();

async function state(articleId: number, userId?: string, error?: string): Promise<Engagement> {
  const [counts] = await db.select({
    likes: sql<number>`count(*) filter (where ${reactions.value} = 1)::int`,
    dislikes: sql<number>`count(*) filter (where ${reactions.value} = -1)::int`,
  }).from(reactions).where(eq(reactions.articleId, articleId));
  const [art] = await db.select({ authorId: articles.authorId, isOwnerPost: articles.isOwnerPost }).from(articles).where(eq(articles.id, articleId));
  const rows = await db.select({
    id: comments.id, parentId: comments.parentId, userId: comments.userId, createdAt: comments.createdAt, body: comments.body,
    name: sql<string | null>`coalesce(${profiles.displayName}, ${profiles.name})`, image: profiles.image, email: profiles.email,
  }).from(comments).leftJoin(profiles, eq(profiles.userId, comments.userId))
    .where(and(eq(comments.articleId, articleId), eq(comments.status, 'visible'))).orderBy(asc(comments.createdAt)).limit(300);
  const reportedByMe = userId
    ? new Set((await db.select({ id: commentReports.commentId }).from(commentReports).where(eq(commentReports.userId, userId))).map((r) => r.id))
    : new Set<number>();
  let mine: -1 | 0 | 1 = 0; let bookmarked = false;
  if (userId) {
    mine = ((await db.select().from(reactions).where(and(eq(reactions.articleId, articleId), eq(reactions.userId, userId))))[0]?.value ?? 0) as -1 | 0 | 1;
    bookmarked = (await db.select().from(bookmarks).where(and(eq(bookmarks.articleId, articleId), eq(bookmarks.userId, userId)))).length > 0;
  }
  const oe = ownerEmail();
  const view = (r: (typeof rows)[number]): Reply => ({
    id: r.id, userId: r.userId, name: r.name ?? 'Reader', image: r.image ?? null, body: r.body, at: r.createdAt.toISOString(), mine: r.userId === userId,
    badge: oe && r.email?.toLowerCase() === oe ? 'owner' : art && !art.isOwnerPost && r.userId === art.authorId ? 'author' : null,
    reported: reportedByMe.has(r.id),
  });
  const thread: Thread[] = buildThread(rows).map((t) => ({ ...view(t), replies: t.replies.map(view) }));
  return { signedIn: !!userId, ...counts, mine, bookmarked, error, total: rows.length, comments: thread };
}

export async function loadEngagement(articleId: number): Promise<Engagement> {
  const id = Number(articleId);
  if (!Number.isInteger(id) || !(await published(id))) return state(0);
  const u = await userOrNull();
  return state(id, u?.id);
}

async function guard(articleId: number, key: string, max: number, windowSec: number) {
  const id = Number(articleId);
  const u = await userOrNull();
  if (!u) return { err: 'Sign in first.' as const };
  if (!Number.isInteger(id) || !(await published(id))) return { err: 'Article not found.' as const };
  if (!(await allow(u.id, key, max, windowSec))) return { err: 'Slow down a little.' as const };
  return { u, id };
}

export async function react(articleId: number, value: number): Promise<Engagement> {
  const g = await guard(articleId, 'react', 30, 60);
  if ('err' in g) return state(Number(articleId), undefined, g.err);
  if (value !== 1 && value !== -1) return state(g.id, g.u.id, 'Invalid reaction.');
  const [cur] = await db.select().from(reactions).where(and(eq(reactions.articleId, g.id), eq(reactions.userId, g.u.id)));
  if (cur?.value === value) await db.delete(reactions).where(and(eq(reactions.articleId, g.id), eq(reactions.userId, g.u.id)));
  else await db.insert(reactions).values({ articleId: g.id, userId: g.u.id, value }).onConflictDoUpdate({ target: [reactions.articleId, reactions.userId], set: { value } });
  return state(g.id, g.u.id);
}

export async function toggleBookmark(articleId: number): Promise<Engagement> {
  const g = await guard(articleId, 'bookmark', 30, 60);
  if ('err' in g) return state(Number(articleId), undefined, g.err);
  const had = (await db.delete(bookmarks).where(and(eq(bookmarks.articleId, g.id), eq(bookmarks.userId, g.u.id))).returning()).length > 0;
  if (!had) await db.insert(bookmarks).values({ articleId: g.id, userId: g.u.id });
  return state(g.id, g.u.id);
}

export async function addComment(articleId: number, raw: string, parentId?: number | null): Promise<Engagement> {
  const parsed = commentInput.safeParse(raw);
  const g = await guard(articleId, 'comment', 5, 60);
  if ('err' in g) return state(Number(articleId), undefined, g.err);
  if (!parsed.success) return state(g.id, g.u.id, 'Comment must be 1 to 2000 characters.');
  if (!(await allow(g.u.id, 'comment_day', 30, 86400))) return state(g.id, g.u.id, 'Daily comment limit reached.');
  let parent: number | null = null;
  if (parentId != null) {
    const [p] = await db.select({ id: comments.id, parentId: comments.parentId }).from(comments)
      .where(and(eq(comments.id, Number(parentId)), eq(comments.articleId, g.id), eq(comments.status, 'visible')));
    if (!p) return state(g.id, g.u.id, 'That comment is no longer there.');
    parent = p.parentId ?? p.id; // replies to replies attach to the top-level comment
  }
  await db.insert(comments).values({ articleId: g.id, userId: g.u.id, body: parsed.data, parentId: parent });
  return state(g.id, g.u.id);
}

/** Only the author of a comment can delete it, enforced in the WHERE clause. Replies cascade. */
export async function deleteOwnComment(articleId: number, commentId: number): Promise<Engagement> {
  const g = await guard(articleId, 'comment_del', 20, 60);
  if ('err' in g) return state(Number(articleId), undefined, g.err);
  await db.delete(comments).where(and(eq(comments.id, Number(commentId)), eq(comments.articleId, g.id), eq(comments.userId, g.u.id)));
  return state(g.id, g.u.id);
}

export async function reportComment(articleId: number, commentId: number, reason: string): Promise<Engagement> {
  const g = await guard(articleId, 'report', 10, 86400);
  if ('err' in g) return state(Number(articleId), undefined, g.err);
  if (!(REPORT_REASONS as readonly string[]).includes(reason)) return state(g.id, g.u.id, 'Pick a reason.');
  const [c] = await db.select().from(comments).where(and(eq(comments.id, Number(commentId)), eq(comments.articleId, g.id)));
  if (!c) return state(g.id, g.u.id, 'That comment is no longer there.');
  if (c.userId === g.u.id) return state(g.id, g.u.id, 'You cannot report your own comment.');
  await db.insert(commentReports).values({ commentId: c.id, userId: g.u.id, reason }).onConflictDoNothing();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(commentReports).where(eq(commentReports.commentId, c.id));
  if (shouldAutoHide(n, c.status)) {
    await db.update(comments).set({ status: 'hidden' }).where(eq(comments.id, c.id));
    await audit('comment_auto_hidden', String(c.id), null);
  }
  return state(g.id, g.u.id);
}
