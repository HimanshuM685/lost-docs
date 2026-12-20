import { notFound, permanentRedirect } from 'next/navigation';
import { TopicListing, topicMeta } from '@/components/topic-page';
import { topicHref } from '@/lib/paginate';
import { getTopic } from '@/lib/topics';

export const revalidate = 3600;
export const generateStaticParams = () => []; // nothing at build time, cached on first visit
type Props = { params: Promise<{ topic: string; page: string }> };

async function read(params: Props['params']) {
  const { topic, page } = await params;
  return { t: getTopic(topic), page: /^[1-9]\d{0,3}$/.test(page) ? Number(page) : null };
}

export async function generateMetadata({ params }: Props) {
  const { t, page } = await read(params);
  return t && page ? topicMeta(t, page) : {};
}

export default async function TopicPageN({ params }: Props) {
  const { t, page } = await read(params);
  if (!t || !page) notFound();
  if (page === 1) permanentRedirect(topicHref(t.slug));
  return <TopicListing topic={t} page={page} />;
}
