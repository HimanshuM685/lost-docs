import Link from 'next/link';
import { TOPICS } from '@/lib/topics';

/** Rendered inside the site layout, which already provides the masthead and footer. */
export default function SiteNotFound() {
  return (
    <section className="topic-empty" aria-labelledby="nf-h">
      <h1 id="nf-h">We could not find that page</h1>
      <p>The link may be old, or the article may have been taken down. Try one of these instead.</p>
      <div className="actions">
        <Link className="btn primary" href="/">Latest articles</Link>
        <Link className="btn" href="/search">Search</Link>
      </div>
      <nav className="topic-nav" aria-label="Topics">
        {TOPICS.map((t) => <Link key={t.slug} href={`/topics/${t.slug}`}>{t.name}</Link>)}
      </nav>
    </section>
  );
}
