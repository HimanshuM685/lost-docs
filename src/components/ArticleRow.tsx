import Link from 'next/link';
import type { Card } from '@/lib/articles';
import { fmtDate } from '@/lib/articles';

export function ArticleRow({ a }: { a: Card }) {
  return (
    <article className="row">
      <Link className="tag" href={`/topics/${a.topicSlug}`}>{a.topicSlug}</Link>
      <h3><Link href={`/articles/${a.slug}`}>{a.title}</Link></h3>
      <p>{a.summary}</p>
      <span className="meta">{fmtDate(a.publishedAt)}</span>
    </article>
  );
}
