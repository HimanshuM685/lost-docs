import { getCollection, type CollectionEntry } from 'astro:content';
import readingTime from 'reading-time';

export type Article = CollectionEntry<'articles'>;

export async function getPublished(): Promise<Article[]> {
  const all = await getCollection('articles', (a) => !a.data.draft);
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const minutes = (a: Article) => Math.max(1, Math.round(readingTime(a.body ?? '').minutes));
export const fmtDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
