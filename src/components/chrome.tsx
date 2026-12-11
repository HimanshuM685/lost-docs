import Link from 'next/link';
import { getTopics } from '@/lib/articles';
import { SITE } from '@/lib/site';
import { AuthLink } from './auth-link';

export async function Masthead() {
  const topics = await getTopics();
  return (
    <header className="masthead">
      <div className="page">
        <Link className="brand" href="/">{SITE.name}</Link>
        <nav aria-label="Topics">
          {topics.map((t) => <Link key={t.slug} href={`/topics/${t.slug}`}>{t.name}</Link>)}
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
      <div className="page">
        <span className="sp">© {new Date().getFullYear()} {SITE.name} · <a href={SITE.parent}>007575.xyz</a></span>
        <Link href="/about">About</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/privacy">Privacy</Link>
        <a href="/rss.xml">RSS</a>
      </div>
    </footer>
  );
}
