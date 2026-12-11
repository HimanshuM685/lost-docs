import { and, desc, eq, ne, sql } from 'drizzle-orm';
import readingTime from 'reading-time';
import { articles, db, profiles } from '@/db/client';
import { TOPICS } from './topics';

export type Article = typeof articles.$inferSelect;
const live = eq(articles.status, 'published');

const cols = {
  id: articles.id, slug: articles.slug, title: articles.title, summary: articles.summary, topicSlug: articles.topicSlug,
  publishedAt: articles.publishedAt, authorId: articles.authorId, isOwnerPost: articles.isOwnerPost, heroUrl: articles.heroUrl, heroAlt: articles.heroAlt, heroW: articles.heroW, heroH: articles.heroH,
};
export type Card = Awaited<ReturnType<typeof getPublished>>[number];

export const getTopics = async () => [...TOPICS];
export const getPublished = (limit = 100) => db.select(cols).from(articles).where(live).orderBy(desc(articles.publishedAt)).limit(limit);
export async function topicCount(slug: string) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(articles).where(and(live, eq(articles.topicSlug, slug)));
  return r.n;
}
export const byTopic = (slug: string, limit: number, offset: number) =>
  db.select(cols).from(articles).where(and(live, eq(articles.topicSlug, slug))).orderBy(desc(articles.publishedAt)).limit(limit).offset(offset);
export const getBySlug = async (slug: string) => (await db.select().from(articles).where(and(live, eq(articles.slug, slug))).limit(1))[0];

export async function related(a: { id: number; topicSlug: string }) {
  const same = await db.select(cols).from(articles).where(and(live, ne(articles.id, a.id), eq(articles.topicSlug, a.topicSlug)))
    .orderBy(desc(articles.publishedAt)).limit(3);
  if (same.length === 3) return same;
  const rest = await db.select(cols).from(articles).where(and(live, ne(articles.id, a.id), ne(articles.topicSlug, a.topicSlug)))
    .orderBy(desc(articles.publishedAt)).limit(3 - same.length);
  return [...same, ...rest];
}

export async function search(q: string) {
  const query = sql`websearch_to_tsquery('english', ${q})`;
  return db.select(cols).from(articles).where(and(live, sql`${articles.search} @@ ${query}`))
    .orderBy(sql`ts_rank(${articles.search}, ${query}) desc`).limit(30);
}

export const minutes = (md: string) => Math.max(1, Math.round(readingTime(md).minutes));
export const fmtDate = (d: Date | null) => (d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');

export async function authorOf(a: { authorId: string; isOwnerPost: boolean }) {
  if (a.isOwnerPost) return null;
  const [p] = await db.select().from(profiles).where(eq(profiles.userId, a.authorId));
  return p?.name ?? 'Guest author';
}
