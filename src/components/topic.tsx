import Link from 'next/link';
import type { Card } from '@/lib/articles';
import { topicHref } from '@/lib/paginate';
import { timeAgo } from '@/lib/time';
import { TOPICS, type Topic } from '@/lib/topics';
import { Thumb } from './stories';

export function TopicHeader({ topic, total }: { topic: Topic; total: number }) {
  return (
    <header className="topic-head">
      <h1>{topic.name}</h1>
      <p className="blurb">{topic.blurb}</p>
      <div className="topic-meta">
        <span className="meta">{total === 1 ? '1 article' : `${total} articles`}</span>
        <Link className="btn" href="/write">Write about {topic.name}</Link>
      </div>
      <nav className="topic-nav" aria-label="Topics">
        {TOPICS.map((t) => (
          <Link key={t.slug} href={`/topics/${t.slug}`} aria-current={t.slug === topic.slug ? 'page' : undefined}>{t.name}</Link>
        ))}
      </nav>
    </header>
  );
}

export function TopicRow({ a }: { a: Card }) {
  return (
    <article className="topic-row">
      <Link href={`/articles/${a.slug}`} className="row-media" tabIndex={-1} aria-hidden="true"><Thumb a={a} sizes="(max-width: 900px) 110px, 150px" /></Link>
      <div>
        <h3><Link href={`/articles/${a.slug}`}>{a.title}</Link></h3>
        <p>{a.summary}</p>
        <span className="meta">{a.isOwnerPost ? '' : 'Guest author, '}{timeAgo(a.publishedAt)}</span>
      </div>
    </article>
  );
}

export function TopicEmpty({ topic }: { topic: Topic }) {
  return (
    <section className="topic-empty" aria-labelledby="empty-h">
      <h2 id="empty-h">No {topic.name} articles yet</h2>
      <p>Be the first to publish one. Write up something you built or ran, and it will appear here once it is reviewed.</p>
      <div className="actions">
        <Link className="btn primary" href="/write">Write for Lost Docs</Link>
        <Link className="btn" href="/">Browse the latest</Link>
      </div>
    </section>
  );
}

export function Pager({ slug, page, pages }: { slug: string; page: number; pages: number }) {
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pages">
      {page > 1 ? <Link href={topicHref(slug, page - 1)} rel="prev">Newer articles</Link> : <span />}
      <span className="meta">Page {page} of {pages}</span>
      {page < pages ? <Link href={topicHref(slug, page + 1)} rel="next">Older articles</Link> : <span />}
    </nav>
  );
}
