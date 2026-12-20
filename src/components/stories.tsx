import Image from 'next/image';
import Link from 'next/link';
import type { Card } from '@/lib/articles';
import { coverTone } from '@/lib/cover';
import { timeAgo } from '@/lib/time';
import { TOPICS } from '@/lib/topics';

const topicName = (slug: string) => TOPICS.find((t) => t.slug === slug)?.name ?? slug;

export function Tag({ slug }: { slug: string }) {
  return <Link className="tag" href={`/topics/${slug}`}>{topicName(slug)}</Link>;
}

/** Small media slot for list rows: the real image, or a colour block carrying the topic name. */
export function Thumb({ a, sizes, priority = false }: { a: Card; sizes: string; priority?: boolean }) {
  if (a.heroUrl)
    return <Image className="thumb" src={a.heroUrl} alt={a.heroAlt} width={a.heroW ?? 1600} height={a.heroH ?? 900} sizes={sizes}
      preload={priority} fetchPriority={priority ? 'high' : 'auto'} />;
  return <div className={`thumb cover tone-${coverTone(a.topicSlug)}`} aria-hidden="true"><span>{topicName(a.topicSlug)}</span></div>;
}

/** Rendered widths, so phones and small slots never download the 1600px original. Keep in step with globals.css. */
const SIZES = { lead: '(max-width: 900px) 100vw, 800px', secondary: '(max-width: 900px) 100vw, 400px', topic: '(max-width: 900px) 96px, 220px' };

const byline = (a: Card) => `${a.isOwnerPost ? '' : 'Guest author, '}${timeAgo(a.publishedAt)}`;

/**
 * Imageless stories become a colour block with the headline set inside (Verge-style cover);
 * stories with an image keep image on top, text below.
 */
export function Story({ a, size, heading }: { a: Card; size: 'lead' | 'secondary' | 'topic'; heading?: 'h1' | 'h2' | 'h3' }) {
  const H = heading ?? (size === 'lead' ? 'h1' : 'h3');
  const body = (
    <>
      <Tag slug={a.topicSlug} />
      <H><Link href={`/articles/${a.slug}`}>{a.title}</Link></H>
      {size !== 'topic' && <p>{a.summary}</p>}
      <span className="meta">{byline(a)}</span>
    </>
  );
  if (!a.heroUrl) return <article className={`story story-${size} cover tone-${coverTone(a.topicSlug)}`}>{body}</article>;
  return (
    <article className={`story story-${size}`}>
      <Link href={`/articles/${a.slug}`} className="story-media" tabIndex={-1} aria-hidden="true"><Thumb a={a} sizes={SIZES[size]} priority={size === 'lead'} /></Link>
      <div className="story-body">{body}</div>
    </article>
  );
}

/** Chronological stream: time on the left, headline and summary on the right. */
export function River({ items }: { items: Card[] }) {
  return (
    <section aria-labelledby="latest-h">
      <div className="masthead-h"><h2 id="latest-h">Latest</h2></div>
      <ol className="river">
        {items.map((a) => (
          <li key={a.id}>
            <time dateTime={a.publishedAt?.toISOString()}>{timeAgo(a.publishedAt)}</time>
            <div>
              <Tag slug={a.topicSlug} />
              <h3><Link href={`/articles/${a.slug}`}>{a.title}</Link></h3>
              <p>{a.summary}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Numbers are real ranks (engagement score), so the numbering carries information. */
export function Popular({ items }: { items: Card[] }) {
  return (
    <aside className="popular" aria-labelledby="popular-h">
      <h2 id="popular-h">Most popular</h2>
      <ol>{items.map((a) => <li key={a.id}><Link href={`/articles/${a.slug}`}>{a.title}</Link></li>)}</ol>
    </aside>
  );
}

export function TopicSection({ t }: { t: { slug: string; name: string; featured: Card; rest: Card[] } }) {
  return (
    <section className="topic-block" aria-labelledby={`t-${t.slug}`}>
      <div className="masthead-h"><h2 id={`t-${t.slug}`}>{t.name}</h2><Link className="btn" href={`/topics/${t.slug}`}>See all</Link></div>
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
      <div className="write-band-actions"><Link className="btn primary" href="/write">Write for Lost Docs</Link><Link href="/write-for-us">Read the writing guide</Link></div>
    </section>
  );
}
