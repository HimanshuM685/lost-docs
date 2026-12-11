import { and, eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { articles, db } from '@/db/client';
import { getTopics } from '@/lib/articles';
import { requireUser } from '@/lib/session';
import { saveSubmission } from '@/app/actions/submissions';
import { ArticleEditor } from '@/components/article-editor';

export const metadata = { title: 'Write', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Write({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser();
  const { id } = await params;
  const topics = await getTopics();
  let a;
  if (id !== 'new') {
    a = (await db.select().from(articles).where(and(eq(articles.id, Number(id)), eq(articles.authorId, u.id), eq(articles.isOwnerPost, false))))[0];
    if (!a || !['draft', 'pending', 'rejected'].includes(a.status)) notFound();
  }
  return (
      <ArticleEditor mode="author" guest action={saveSubmission} backHref="/account" author={u.name} topics={topics} guidelines a={a ? { id: a.id, title: a.title, summary: a.summary, topicSlug: a.topicSlug, bodyMd: a.bodyMd, heroAlt: a.heroAlt, heroUrl: a.heroUrl ?? null, status: a.status, reviewNote: a.reviewNote ?? null } : undefined} />
  );
}
