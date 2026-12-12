import { and, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { articles, db } from '@/db/client';

/** After an author changes their name, refresh the cached pages that print it instead of waiting out the ISR window. */
export async function revalidateAuthor(userId: string) {
  const rows = await db.select({ slug: articles.slug }).from(articles).where(and(eq(articles.authorId, userId), eq(articles.status, 'published'))).limit(200);
  for (const r of rows) revalidatePath(`/articles/${r.slug}`);
  revalidatePath(`/u/${userId}`);
}
