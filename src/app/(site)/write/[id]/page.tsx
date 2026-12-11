import { and, eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { articles, db } from '@/db/client';
import { getTopics } from '@/lib/articles';
import { requireUser } from '@/lib/session';
import { SubmissionForm } from './form';

export const metadata = { title: 'Write', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Write({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser();
  const { id } = await params;
  const topics = await getTopics();
  let a;
  if (id !== 'new') {
    a = (await db.select().from(articles).where(and(eq(articles.id, Number(id)), eq(articles.authorId, u.id), eq(articles.isOwnerPost, false))))[0];
    if (!a || !['draft', 'rejected'].includes(a.status)) notFound();
  }
  return (
    <>
      <h1 className="page-title">{a ? 'Edit your article' : 'Write an article'}</h1>
      <p className="meta">Drafts are private. Submitted articles are reviewed by the editor before they appear. Only things you actually built or ran, please.</p>
      <SubmissionForm topics={topics} a={a ? { id: a.id, title: a.title, summary: a.summary, topicSlug: a.topicSlug, bodyMd: a.bodyMd, heroAlt: a.heroAlt } : undefined} />
    </>
  );
}
