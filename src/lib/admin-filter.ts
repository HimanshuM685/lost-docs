import { ilike, or } from 'drizzle-orm';
import { articles } from '@/db/client';

export const cleanQ = (raw: string | undefined) => (raw ?? '').trim().slice(0, 100);

/** Case-insensitive match on title or summary. LIKE wildcards in the input are escaped. Undefined when there is no query. */
export function searchWhere(q: string) {
  if (!q) return undefined;
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
  return or(ilike(articles.title, like), ilike(articles.summary, like));
}
