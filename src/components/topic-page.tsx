import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Story } from '@/components/stories';
import { Pager, TopicEmpty, TopicHeader, TopicRow } from '@/components/topic';
import { byTopic, topicCount } from '@/lib/articles';
import { PER_PAGE, pageInfo, topicHref } from '@/lib/paginate';
import type { Topic } from '@/lib/topics';

export const topicMeta = (t: Topic, page = 1): Metadata => ({
  title: page > 1 ? `${t.name}, page ${page}` : t.name,
  description: t.blurb,
  alternates: { canonical: topicHref(t.slug, page) },
});

/** Shared by /topics/x and /topics/x/page/N. Reads no search params, so both stay cacheable. */
export async function TopicListing({ topic: t, page }: { topic: Topic; page: number }) {
  const total = await topicCount(t.slug);
  const p = pageInfo(total, page);
  if (p.outOfRange) redirect(topicHref(t.slug, p.page));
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
