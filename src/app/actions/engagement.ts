'use server';
// Reads live in /api/articles/[id]/{comments,me}. These actions are mutations only; each returns the fresh state.
import { and, eq, sql } from 'drizzle-orm';
import { bookmarks, commentReports, comments, db, reactions } from '@/db/client';
import { engagementFor, isPublished } from '@/lib/engagement-data';
import type { Engagement } from '@/lib/engagement-types';
import { allow } from '@/lib/ratelimit';
import { audit, userOrNull } from '@/lib/session';
import { REPORT_REASONS, shouldAutoHide } from '@/lib/thread';
import { commentInput } from '@/lib/validate';

async function guard(articleId: number, key: string, max: number, windowSec: number) {
  const id = Number(articleId);
  const [u, live] = await Promise.all([userOrNull(), Number.isInteger(id) && isPublished(id)]);
  if (!u) return { err: 'Sign in with Google first.' as const };
  if (!live) return { err: 'Article not found.' as const };
  if (!(await allow(u.id, key, max, windowSec))) return { err: 'Slow down a little.' as const };
  return { u, id };
}

export async function react(articleId: number, value: number): Promise<Engagement> {
  const g = await guard(articleId, 'react', 30, 60);
  if ('err' in g) return engagementFor(Number(articleId), undefined, g.err);
  if (value !== 1 && value !== -1) return engagementFor(g.id, g.u.id, 'Invalid reaction.');
  const [cur] = await db.select().from(reactions).where(and(eq(reactions.articleId, g.id), eq(reactions.userId, g.u.id)));
  if (cur?.value === value) await db.delete(reactions).where(and(eq(reactions.articleId, g.id), eq(reactions.userId, g.u.id)));
  else await db.insert(reactions).values({ articleId: g.id, userId: g.u.id, value }).onConflictDoUpdate({ target: [reactions.articleId, reactions.userId], set: { value } });
  return engagementFor(g.id, g.u.id);
}

export async function toggleBookmark(articleId: number): Promise<Engagement> {
  const g = await guard(articleId, 'bookmark', 30, 60);
  if ('err' in g) return engagementFor(Number(articleId), undefined, g.err);
  const had = (await db.delete(bookmarks).where(and(eq(bookmarks.articleId, g.id), eq(bookmarks.userId, g.u.id))).returning()).length > 0;
  if (!had) await db.insert(bookmarks).values({ articleId: g.id, userId: g.u.id });
  return engagementFor(g.id, g.u.id);
}

export async function addComment(articleId: number, raw: string, parentId?: number | null): Promise<Engagement> {
  const parsed = commentInput.safeParse(raw);
  const g = await guard(articleId, 'comment', 5, 60);
  if ('err' in g) return engagementFor(Number(articleId), undefined, g.err);
  if (!parsed.success) return engagementFor(g.id, g.u.id, 'Comment must be 1 to 2000 characters.');
  if (!(await allow(g.u.id, 'comment_day', 30, 86400))) return engagementFor(g.id, g.u.id, 'Daily comment limit reached.');
  let parent: number | null = null;
  if (parentId != null) {
    const [p] = await db.select({ id: comments.id, parentId: comments.parentId }).from(comments)
      .where(and(eq(comments.id, Number(parentId)), eq(comments.articleId, g.id), eq(comments.status, 'visible')));
    if (!p) return engagementFor(g.id, g.u.id, 'That comment is no longer there.');
    parent = p.parentId ?? p.id; // replies to replies attach to the top-level comment
  }
  await db.insert(comments).values({ articleId: g.id, userId: g.u.id, body: parsed.data, parentId: parent });
  return engagementFor(g.id, g.u.id);
}

/** Only the author of a comment can delete it, enforced in the WHERE clause. Replies cascade. */
export async function deleteOwnComment(articleId: number, commentId: number): Promise<Engagement> {
  const g = await guard(articleId, 'comment_del', 20, 60);
  if ('err' in g) return engagementFor(Number(articleId), undefined, g.err);
  await db.delete(comments).where(and(eq(comments.id, Number(commentId)), eq(comments.articleId, g.id), eq(comments.userId, g.u.id)));
  return engagementFor(g.id, g.u.id);
}

/** Any signed-in reader can report a visible comment that is not their own, once. Three reports hide it for the owner to review. */
export async function reportComment(articleId: number, commentId: number, reason: string): Promise<Engagement> {
  const g = await guard(articleId, 'report', 10, 86400);
  if ('err' in g) return engagementFor(Number(articleId), undefined, g.err);
  if (!(REPORT_REASONS as readonly string[]).includes(reason)) return engagementFor(g.id, g.u.id, 'Pick a reason.');
  const [c] = await db.select().from(comments).where(and(eq(comments.id, Number(commentId)), eq(comments.articleId, g.id), eq(comments.status, 'visible')));
  if (!c) return engagementFor(g.id, g.u.id, 'That comment is no longer there.');
  if (c.userId === g.u.id) return engagementFor(g.id, g.u.id, 'You cannot report your own comment.');
  const added = await db.insert(commentReports).values({ commentId: c.id, userId: g.u.id, reason }).onConflictDoNothing().returning({ id: commentReports.commentId });
  if (added.length) await audit('comment_reported', `${c.id}:${reason}`, g.u.id);
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(commentReports).where(eq(commentReports.commentId, c.id));
  if (shouldAutoHide(n, c.status)) {
    await db.update(comments).set({ status: 'hidden' }).where(eq(comments.id, c.id));
    await audit('comment_auto_hidden', String(c.id), null);
  }
  return engagementFor(g.id, g.u.id);
}
