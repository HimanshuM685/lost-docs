import Link from 'next/link';
import { FEATURED, TOPICS } from '@/lib/topics';
import { SITE } from '@/lib/site';
import { ThemeToggle } from './theme-toggle';
import { UserMenu } from './user-menu';
import { MobileNav } from './mobile-nav';

export function Masthead() {
  return (
    <header className="masthead">
      <div className="page">
        <Link className="brand" href="/">{SITE.name}</Link>
        <nav aria-label="Topics" className="desktop-nav">
          {FEATURED.map((t) => <Link key={t.slug} href={`/topics/${t.slug}`}>{t.name}</Link>)}
          <Link href="/search">Search</Link>
          <ThemeToggle />
          <UserMenu />
          <a className="network" href={SITE.parent}>007575.xyz</a>
        </nav>
        <MobileNav />
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="page cols">
        <div>
          <div className="brand">{SITE.name}</div>
          <p>{SITE.tagline}</p>
        </div>
        <nav aria-label="Topics"><h2>Topics</h2>
          <ul>{TOPICS.map((t) => <li key={t.slug}><Link prefetch={false} href={`/topics/${t.slug}`}>{t.name}</Link></li>)}</ul>
        </nav>
        <nav aria-label="Site"><h2>Site</h2>
          <ul>
            <li><Link prefetch={false} href="/about">About</Link></li><li><Link prefetch={false} href="/contact">Contact</Link></li>
            <li><Link prefetch={false} href="/privacy">Privacy</Link></li><li><Link prefetch={false} href="/cookies">Cookies</Link></li>
            <li><Link prefetch={false} href="/write-for-us">Write for us</Link></li>
            <li><a href="/rss.xml">RSS</a></li>
          </ul>
        </nav>
        <nav aria-label="Network"><h2>Network</h2>
          <ul>
            <li><a href={SITE.parent}>007575.xyz</a></li>
            <li><a href={SITE.projects}>Projects</a></li>
            <li><a href={SITE.source}>Source on GitHub</a></li>
          </ul>
        </nav>
        <p className="fine">© {new Date().getFullYear()} {SITE.name}. Part of 007575.xyz.</p>
      </div>
    </footer>
  );
}

export function CompactFooter() {
  return (
    <footer className="footer compact">
      <div className="page">
        <span>© {new Date().getFullYear()} {SITE.name}</span>
        <nav aria-label="Site">
          <Link prefetch={false} href="/about">About</Link><Link prefetch={false} href="/contact">Contact</Link>
          <Link prefetch={false} href="/privacy">Privacy</Link><Link prefetch={false} href="/cookies">Cookies</Link>
          <a href="/rss.xml">RSS</a>
        </nav>
      </div>
    </footer>
  );
}
