import Link from 'next/link';
import { pageInfo } from '@/lib/paginate';

export function PageHeader({ title, sub, actions }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="adm-head">
      <div><h1>{title}</h1>{sub && <p className="adm-sub">{sub}</p>}</div>
      {actions && <div className="adm-head-actions">{actions}</div>}
    </header>
  );
}

export function StatCard({ label, value, href, tone }: { label: string; value: React.ReactNode; href?: string; tone?: 'warn' | 'ok' }) {
  const inner = <><span className="adm-stat-n">{value}</span><span className="adm-stat-l">{label}</span></>;
  return href ? <Link href={href} className={`adm-stat ${tone ?? ''}`}>{inner}</Link> : <div className={`adm-stat ${tone ?? ''}`}>{inner}</div>;
}

const STATUS: Record<string, string> = { pending: 'warn', published: 'ok', rejected: 'bad', draft: '', visible: 'ok', hidden: 'bad' };
export const Badge = ({ children, tone }: { children: string; tone?: string }) => <span className={`adm-badge ${tone ?? STATUS[children] ?? ''}`}>{children}</span>;

export function Tabs({ items }: { items: { href: string; label: string; count?: number; active: boolean }[] }) {
  return (
    <nav className="adm-tabs" aria-label="Filter">
      {items.map((t) => <Link key={t.href} href={t.href} aria-current={t.active ? 'page' : undefined}>{t.label}{t.count !== undefined && <span>{t.count}</span>}</Link>)}
    </nav>
  );
}

/** GET form: keeps the other params as hidden fields so searching does not drop the active filter. */
export function SearchBox({ q, keep = {}, placeholder = 'Search' }: { q?: string; keep?: Record<string, string | undefined>; placeholder?: string }) {
  return (
    <form className="adm-search" role="search">
      {Object.entries(keep).map(([k, v]) => v ? <input key={k} type="hidden" name={k} value={v} /> : null)}
      <input type="search" name="q" defaultValue={q} placeholder={placeholder} aria-label={placeholder} maxLength={100} />
      <button className="adm-btn">Search</button>
    </form>
  );
}

/** Prev/next links carrying the current params. `total` is the row count; the page is clamped by pageInfo. */
export function Pager({ total, raw, perPage, base, params }: { total: number; raw: unknown; perPage: number; base: string; params: Record<string, string | undefined> }) {
  const p = pageInfo(total, raw, perPage);
  if (p.pages <= 1) return null;
  const href = (n: number) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries(params)) if (v) u.set(k, v); u.set('page', String(n)); return `${base}?${u}`; };
  return (
    <nav className="adm-pager" aria-label="Pages">
      {p.page > 1 ? <Link href={href(p.page - 1)}>← Previous</Link> : <span />}
      <span>Page {p.page} of {p.pages} · {total} total</span>
      {p.page < p.pages ? <Link href={href(p.page + 1)}>Next →</Link> : <span />}
    </nav>
  );
}

export const EmptyState = ({ title, text }: { title: string; text?: string }) => (
  <div className="adm-empty"><b>{title}</b>{text && <p>{text}</p>}</div>
);

export const wordsOf = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
