import { notFound } from 'next/navigation';
import { ArticleRow } from '@/components/ArticleRow';
import { byTopic, getTopics } from '@/lib/articles';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const t = (await getTopics()).find((x) => x.slug === topic);
  return t ? { title: t.name, description: `Lost Docs articles on ${t.name}.`, alternates: { canonical: `/topics/${t.slug}` } } : {};
}

export default async function Topic({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const t = (await getTopics()).find((x) => x.slug === topic);
  if (!t) notFound();
  const items = await byTopic(t.slug);
  return (
    <>
      <h1 className="page-title">{t.name}</h1>
      {items.length ? items.map((a) => <ArticleRow key={a.id} a={a} />) : <p>Nothing here yet.</p>}
    </>
  );
}
