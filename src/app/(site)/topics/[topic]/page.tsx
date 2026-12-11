import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { Story } from '@/components/stories';
import { Pager, TopicEmpty, TopicHeader, TopicRow } from '@/components/topic';
import { byTopic, topicCount } from '@/lib/articles';
import { PER_PAGE, pageInfo } from '@/lib/paginate';
import { getTopic } from '@/lib/topics';

type Props = { params: Promise<{ topic: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const t = getTopic((await params).topic);
  if (!t) return {};
  const page = Number.parseInt((await searchParams).page ?? '1', 10);
  return {
    title: page > 1 ? `${t.name}, page ${page}` : t.name,
    description: t.blurb,
    alternates: { canonical: page > 1 ? `/topics/${t.slug}?page=${page}` : `/topics/${t.slug}` },
  };
}

export default async function TopicPage({ params, searchParams }: Props) {
  const t = getTopic((await params).topic);
  if (!t) notFound();
  const total = await topicCount(t.slug);
  const p = pageInfo(total, (await searchParams).page);
  if (p.outOfRange) redirect(p.page > 1 ? `/topics/${t.slug}?page=${p.page}` : `/topics/${t.slug}`);
  const items = total ? await byTopic(t.slug, PER_PAGE, p.offset) : [];
  const [first, ...rest] = items;
  const feature = p.page === 1 ? first : undefined;
  const list = p.page === 1 ? rest : items;
  return (
    <>
      <TopicHeader topic={t} total={total} />
      {total === 0 && <TopicEmpty topic={t} />}
      {feature && <div className="topic-feature"><Story a={feature} size="lead" heading="h2" /></div>}
      {list.length > 0 && <div className="topic-list">{list.map((a) => <TopicRow key={a.id} a={a} />)}</div>}
      <Pager slug={t.slug} page={p.page} pages={p.pages} />
    </>
  );
}
