'use server';
import { and, asc, eq, sql } from 'drizzle-orm';
import { articles, bookmarks, comments, db, profiles, reactions } from '@/db/client';
import { allow } from '@/lib/ratelimit';
import { userOrNull } from '@/lib/session';
import { commentInput } from '@/lib/validate';

export type Engagement = {
  signedIn: boolean; likes: number; dislikes: number; mine: -1 | 0 | 1; bookmarked: boolean;
  comments: { id: number; name: string; body: string; at: string }[]; error?: string;
};

const published = async (id: number) => (await db.select({ id: articles.id }).from(articles).where(and(eq(articles.id, id), eq(articles.status, 'published'))))[0];

async function state(articleId: number, userId?: string, error?: string): Promise<Engagement> {
  const [counts] = await db.select({
    likes: sql<number>`count(*) filter (where ${reactions.value} = 1)::int`,
    dislikes: sql<number>`count(*) filter (where ${reactions.value} = -1)::int`,
  }).from(reactions).where(eq(reactions.articleId, articleId));
  const rows = await db.select({ id: comments.id, name: profiles.name, body: comments.body, at: comments.createdAt })
    .from(comments).leftJoin(profiles, eq(profiles.userId, comments.userId))
    .where(and(eq(comments.articleId, articleId), eq(comments.status, 'visible'))).orderBy(asc(comments.createdAt)).limit(200);
  let mine: -1 | 0 | 1 = 0; let bookmarked = false;
  if (userId) {
    mine = ((await db.select().from(reactions).where(and(eq(reactions.articleId, articleId), eq(reactions.userId, userId))))[0]?.value ?? 0) as -1 | 0 | 1;
    bookmarked = (await db.select().from(bookmarks).where(and(eq(bookmarks.articleId, articleId), eq(bookmarks.userId, userId)))).length > 0;
  }
  return { signedIn: !!userId, ...counts, mine, bookmarked, error, comments: rows.map((r) => ({ id: r.id, name: r.name ?? 'Reader', body: r.body, at: r.at.toISOString() })) };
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

export async function addComment(articleId: number, raw: string): Promise<Engagement> {
  const parsed = commentInput.safeParse(raw);
  const g = await guard(articleId, 'comment', 5, 60);
  if ('err' in g) return state(Number(articleId), undefined, g.err);
  if (!parsed.success) return state(g.id, g.u.id, 'Comment must be 1 to 2000 characters.');
  if (!(await allow(g.u.id, 'comment_day', 30, 86400))) return state(g.id, g.u.id, 'Daily comment limit reached.');
  await db.insert(comments).values({ articleId: g.id, userId: g.u.id, body: parsed.data });
  return state(g.id, g.u.id);
}
