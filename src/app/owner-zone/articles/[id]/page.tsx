import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { articles, db } from '@/db/client';
import { authorOf, getTopics } from '@/lib/articles';
import { ArticleEditor } from '@/components/article-editor';
import { SITE } from '@/lib/site';
import { ownerBase, requireOwner } from '@/lib/session';
import { ConfirmButton } from '@/components/admin-confirm';
import { positiveInt } from '@/lib/review';
import { deleteArticle, saveOwnerArticle } from '../../actions';

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;
  const topics = await getTopics();
  const a = id === 'new' ? undefined : (positiveInt(id) ? (await db.select().from(articles).where(eq(articles.id, positiveInt(id)!)))[0] : undefined);
  if (id !== 'new' && !a) notFound();
  return (
    <>
      <ArticleEditor mode="owner" guest={!!a && !a.isOwnerPost} action={saveOwnerArticle} backHref={`${ownerBase()}/articles`} author={(a && (await authorOf(a))?.name) || SITE.author.name} topics={topics} a={a ? { id: a.id, slug: a.slug, title: a.title, summary: a.summary, topicSlug: a.topicSlug, bodyMd: a.bodyMd, status: a.status, heroUrl: a.heroUrl, heroAlt: a.heroAlt, reviewNote: a.reviewNote } : undefined} />
      {a && <form action={deleteArticle} style={{ marginTop: 24 }}><input type="hidden" name="id" value={a.id} /><ConfirmButton message="Delete this article, its comments and its image for good?">Delete article</ConfirmButton></form>}
    </>
  );
}
