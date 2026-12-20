import { notFound } from 'next/navigation';
import { TopicListing, topicMeta } from '@/components/topic-page';
import { getTopic, TOPICS } from '@/lib/topics';

export const revalidate = 3600;
export const dynamicParams = false; // the topic list is fixed, so anything else is a 404
export const generateStaticParams = () => TOPICS.map((t) => ({ topic: t.slug }));
type Props = { params: Promise<{ topic: string }> };

export async function generateMetadata({ params }: Props) {
  const t = getTopic((await params).topic);
  return t ? topicMeta(t) : {};
}

export default async function TopicPage({ params }: Props) {
  const t = getTopic((await params).topic);
  if (!t) notFound();
  return <TopicListing topic={t} page={1} />;
}
