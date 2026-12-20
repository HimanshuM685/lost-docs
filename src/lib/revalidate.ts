import { and, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { articles, db, profiles } from '@/db/client';

/** After an author changes their name or username (pass the old one), refresh the cached pages that print it instead of waiting out the ISR window. */
export async function revalidateAuthor(userId: string, oldUsername?: string | null) {
  const [rows, [p]] = await Promise.all([
    db.select({ slug: articles.slug }).from(articles).where(and(eq(articles.authorId, userId), eq(articles.status, 'published'))).limit(200),
    db.select({ username: profiles.username }).from(profiles).where(eq(profiles.userId, userId)),
  ]);
  for (const r of rows) revalidatePath(`/articles/${r.slug}`);
  // The id path is cached too: it redirects to the username.
  for (const k of new Set([userId, p?.username, oldUsername])) if (k) revalidatePath(`/u/${k}`);
}
