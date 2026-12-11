'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Item = { href: string; label: string; count?: number; hot?: boolean };

export function AdminNav({ items, base }: { items: Item[]; base: string }) {
  const path = usePathname();
  const active = (href: string) => (href === base || href === '/' ? path === href : path === href || path.startsWith(href + '/'));
  return (
    <nav className="adm-nav" aria-label="Admin">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={active(i.href) ? 'page' : undefined}>
          {i.label}{i.count ? <span className={`adm-count${i.hot ? '' : ' quiet'}`}>{i.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
