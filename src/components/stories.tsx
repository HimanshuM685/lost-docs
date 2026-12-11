import Link from 'next/link';
import type { Card } from '@/lib/articles';
import { timeAgo } from '@/lib/time';
import { TOPICS } from '@/lib/topics';

const topicName = (slug: string) => TOPICS.find((t) => t.slug === slug)?.name ?? slug;

export function Tag({ slug }: { slug: string }) {
  return <Link className="tag" href={`/topics/${slug}`}>{topicName(slug)}</Link>;
}

/** Real hero image if present, otherwise a quiet typographic tile (no extra requests). */
export function Thumb({ a, priority = false }: { a: Card; priority?: boolean }) {
  if (a.heroUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="thumb" src={a.heroUrl} alt={a.heroAlt} width={a.heroW ?? 1600} height={a.heroH ?? 900}
      decoding="async" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} />;
  return <div className="thumb tile" aria-hidden="true" data-topic={a.topicSlug}><span>{topicName(a.topicSlug)[0]}</span></div>;
}

export function Story({ a, size, heading }: { a: Card; size: 'lead' | 'secondary' | 'topic'; heading?: 'h1' | 'h2' | 'h3' }) {
  const H = heading ?? (size === 'lead' ? 'h1' : 'h3');
  return (
    <article className={`story story-${size}`}>
      <Link href={`/articles/${a.slug}`} className="story-media" tabIndex={-1} aria-hidden="true"><Thumb a={a} priority={size === 'lead'} /></Link>
      <div className="story-body">
        <Tag slug={a.topicSlug} />
        <H><Link href={`/articles/${a.slug}`}>{a.title}</Link></H>
        {size !== 'topic' && <p>{a.summary}</p>}
        <span className="meta">{a.isOwnerPost ? '' : 'Guest author · '}{timeAgo(a.publishedAt)}</span>
      </div>
    </article>
  );
}

export function LatestFeed({ items }: { items: Card[] }) {
  return (
    <aside className="latest" aria-labelledby="latest-h">
      <h2 id="latest-h" className="section-title">Latest</h2>
      <ol>
        {items.map((a) => (
          <li key={a.id}>
            <Tag slug={a.topicSlug} />
            <Link href={`/articles/${a.slug}`}>{a.title}</Link>
            <span className="meta">{timeAgo(a.publishedAt)}</span>
          </li>
        ))}
      </ol>
    </aside>
  );
}

export function TopicSection({ t }: { t: { slug: string; name: string; featured: Card; rest: Card[] } }) {
  return (
    <section className="topic-block" aria-labelledby={`t-${t.slug}`}>
      <header><h2 id={`t-${t.slug}`}>{t.name}</h2><Link href={`/topics/${t.slug}`}>See all →</Link></header>
      <Story a={t.featured} size="topic" />
      {t.rest.length > 0 && (
        <ul className="compact">
          {t.rest.map((a) => <li key={a.id}><Link href={`/articles/${a.slug}`}>{a.title}</Link><span className="meta">{timeAgo(a.publishedAt)}</span></li>)}
        </ul>
      )}
    </section>
  );
}

export function PromiseStrip() {
  return (
    <p className="promise">
      Every article comes from something actually built or run. <Link href="/about">About Lost Docs</Link>
    </p>
  );
}

export function WriteBand() {
  return (
    <section className="write-band" aria-labelledby="write-h">
      <div><h2 id="write-h">Built something? Publish it here.</h2>
        <p>Sign in with Google, write up what you built or ran, and submit it. Every submission is read before it goes live.</p></div>
      <Link className="btn primary" href="/write">Write for Lost Docs</Link>
    </section>
  );
}
