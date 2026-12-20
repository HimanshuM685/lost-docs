import { and, desc, eq, getTableColumns, ne, sql } from 'drizzle-orm';
import { cache } from 'react';
import readingTime from 'reading-time';
import { articles, comments, db, profiles, reactions } from '@/db/client';
import { slugRe } from './slug';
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
const { search: _search, ...articleCols } = getTableColumns(articles); // the tsvector is big and never read here
/** cache() lets generateMetadata and the page share one query per request. */
export const getBySlug = cache(async (slug: string) => (!slugRe.test(slug) ? undefined : (await db.select(articleCols).from(articles).where(and(live, eq(articles.slug, slug))).limit(1))[0]));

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

/** The guest author's public identity: the name they chose, else their Google name, plus their Google photo. No username means no public page to link to. Null for the owner's own posts. */
export const authorOf = cache(async (a: { authorId: string; isOwnerPost: boolean }) => {
  if (a.isOwnerPost) return null;
  const [p] = await db.select({ displayName: profiles.displayName, username: profiles.username, name: profiles.name, image: profiles.image, deleteAfter: profiles.deleteAfter }).from(profiles).where(eq(profiles.userId, a.authorId));
  if (p?.deleteAfter) return { name: 'Guest author', image: null, username: null };
  return { name: p?.displayName ?? p?.name ?? 'Guest author', image: p?.image ?? null, username: p?.username ?? null };
});

/** Most discussed and liked in the last 30 days: likes + 2 x visible comments. Empty until readers engage. */
export async function getPopular(limit = 5) {
  const score = sql<number>`(
    (select count(*) from ${reactions} where ${reactions.articleId} = ${articles.id} and ${reactions.value} = 1)
    + 2 * (select count(*) from ${comments} where ${comments.articleId} = ${articles.id} and ${comments.status} = 'visible')
  )::int`;
  const rows = await db.select({ ...cols, score }).from(articles)
    .where(and(live, sql`${articles.publishedAt} > now() - interval '30 days'`))
    .orderBy(desc(score), desc(articles.publishedAt)).limit(limit);
  return rows.filter((r) => r.score > 0);
}

/** Published articles by one author (reader or owner), newest first. */
export const byAuthor = (authorId: string, limit = 50) =>
  db.select(cols).from(articles).where(and(live, eq(articles.authorId, authorId))).orderBy(desc(articles.publishedAt)).limit(limit);
