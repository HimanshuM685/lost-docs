import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { articles, db } from '@/db/client';
import { getTopics } from '@/lib/articles';
import { requireOwner } from '@/lib/session';
import { deleteArticle } from '../../actions';
import { Editor } from './editor';

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;
  const topics = await getTopics();
  const a = id === 'new' ? undefined : (await db.select().from(articles).where(eq(articles.id, Number(id))))[0];
  if (id !== 'new' && !a) notFound();
  return (
    <>
      <h1>{a ? 'Edit article' : 'New article'}</h1>
      <Editor topics={topics} a={a ? { id: a.id, slug: a.slug, title: a.title, summary: a.summary, topicSlug: a.topicSlug, bodyMd: a.bodyMd, status: a.status, heroUrl: a.heroUrl, heroAlt: a.heroAlt } : undefined} />
      {a && <form action={deleteArticle} style={{ marginTop: 24 }}><input type="hidden" name="id" value={a.id} /><button className="ghost">Delete article</button></form>}
    </>
  );
}
