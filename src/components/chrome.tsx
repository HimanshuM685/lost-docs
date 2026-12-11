import Link from 'next/link';
import { TOPICS } from '@/lib/topics';
import { SITE } from '@/lib/site';
import { AuthLink } from './auth-link';

export function Masthead() {
  return (
    <header className="masthead">
      <div className="page">
        <Link className="brand" href="/">{SITE.name}</Link>
        <nav aria-label="Topics">
          {TOPICS.map((t) => <Link key={t.slug} href={`/topics/${t.slug}`}>{t.name}</Link>)}
          <Link href="/search">Search</Link>
          <AuthLink />
          <a href={SITE.parent}>007575.xyz ↗</a>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="page cols">
        <div>
          <b>{SITE.name}</b><br />{SITE.tagline}<br />
          © {new Date().getFullYear()} · <a href={SITE.parent}>007575.xyz</a>
        </div>
        <nav aria-label="Topics"><h2>Topics</h2>
          <ul>{TOPICS.map((t) => <li key={t.slug}><Link href={`/topics/${t.slug}`}>{t.name}</Link></li>)}</ul>
        </nav>
        <nav aria-label="Site"><h2>Site</h2>
          <ul>
            <li><Link href="/about">About</Link></li><li><Link href="/contact">Contact</Link></li>
            <li><Link href="/privacy">Privacy</Link></li><li><Link href="/write">Write for us</Link></li>
            <li><a href="/rss.xml">RSS</a></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
