import Link from 'next/link';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { articles, db } from '@/db/client';
import { Badge, EmptyState, PageHeader, Pager, SearchBox, Tabs } from '@/components/admin';
import { NOTES } from '@/lib/notes';
import { pageInfo } from '@/lib/paginate';
import { ownerBase, requireOwner } from '@/lib/session';
import { timeAgo } from '@/lib/time';
import { getTopic, TOPICS } from '@/lib/topics';

const PER = 25;
const STATUSES = ['pending', 'published', 'draft', 'rejected'] as const;

export default async function List({ searchParams }: { searchParams: Promise<{ note?: string; status?: string; q?: string; topic?: string; page?: string }> }) {
  await requireOwner();
  const sp = await searchParams;
  const b = ownerBase();
  const status = STATUSES.find((s) => s === sp.status);
  const topic = getTopic(sp.topic ?? '')?.slug;
  const q = (sp.q ?? '').trim().slice(0, 100);
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
  const base = and(topic ? eq(articles.topicSlug, topic) : undefined, q ? or(ilike(articles.title, like), ilike(articles.summary, like)) : undefined);
  const where = and(base, status ? eq(articles.status, status) : undefined);

  const [counts, [{ total }]] = await Promise.all([
    db.select({ s: articles.status, n: sql<number>`count(*)::int` }).from(articles).where(base).groupBy(articles.status),
    db.select({ total: sql<number>`count(*)::int` }).from(articles).where(where),
  ]);
  const pg = pageInfo(total, sp.page, PER);
  const rows = await db.select({ id: articles.id, slug: articles.slug, title: articles.title, status: articles.status, topic: articles.topicSlug, own: articles.isOwnerPost, updatedAt: articles.updatedAt })
    .from(articles).where(where).orderBy(desc(articles.updatedAt)).limit(PER).offset(pg.offset);

  const n = (s: string) => counts.find((c) => c.s === s)?.n ?? 0;
  const link = (s?: string) => { const u = new URLSearchParams(); if (s) u.set('status', s); if (q) u.set('q', q); if (topic) u.set('topic', topic); const t = u.toString(); return `${b}/articles${t ? `?${t}` : ''}`; };
  const note = NOTES[sp.note ?? ''];
  return (
    <>
      <PageHeader title="Articles" sub={`${counts.reduce((a, c) => a + c.n, 0)} in total`} actions={<Link className="adm-btn primary" href={`${b}/articles/new`}>+ New article</Link>} />
      {note && <p className="adm-notice warn">{note}</p>}
      <Tabs items={[{ href: link(), label: 'All', count: counts.reduce((a, c) => a + c.n, 0), active: !status }, ...STATUSES.map((s) => ({ href: link(s), label: s[0].toUpperCase() + s.slice(1), count: n(s), active: status === s }))]} />
      <div className="adm-toolbar">
        <SearchBox q={q} keep={{ status, topic }} placeholder="Search title or summary" />
        <form style={{ display: 'flex', gap: 6 }}>
          {status && <input type="hidden" name="status" value={status} />}{q && <input type="hidden" name="q" value={q} />}
          <select name="topic" defaultValue={topic ?? ''} aria-label="Topic"><option value="">All topics</option>{TOPICS.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select>
          <button className="adm-btn">Filter</button>
        </form>
      </div>
      {rows.length === 0 ? <EmptyState title="No articles" text={q || topic || status ? 'Nothing matches these filters.' : 'Create the first one.'} /> : (
        <div className="adm-table-wrap"><table className="adm-table">
          <thead><tr><th>Title</th><th>Topic</th><th>Status</th><th>By</th><th>Updated</th><th></th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}>
              <td><Link href={`${b}/articles/${r.id}`}>{r.title}</Link></td>
              <td>{getTopic(r.topic)?.name ?? r.topic}</td><td><Badge>{r.status}</Badge></td>
              <td className="muted">{r.own ? 'You' : 'Reader'}</td><td className="muted">{timeAgo(r.updatedAt)}</td>
              <td><div className="adm-actions">
                {r.status === 'pending' && <Link className="adm-btn" href={`${b}/queue?id=${r.id}`}>Review</Link>}
                {r.status === 'published' && <Link className="adm-btn" href={`/articles/${r.slug}`}>View</Link>}
              </div></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <Pager total={total} raw={sp.page} perPage={PER} base={`${b}/articles`} params={{ status, q: q || undefined, topic }} />
    </>
  );
}
