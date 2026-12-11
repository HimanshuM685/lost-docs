import Link from 'next/link';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { articles, auditLog, commentReports, db, profiles } from '@/db/client';
import { Badge, EmptyState, PageHeader, StatCard } from '@/components/admin';
import { storedBytes, MAX_STORE_BYTES } from '@/lib/images';
import { ownerBase, requireOwner } from '@/lib/session';
import { timeAgo } from '@/lib/time';
import { getTopic } from '@/lib/topics';

export default async function Overview() {
  await requireOwner();
  const b = ownerBase();
  const [byStatus, [reported], oldest, recent, bytes] = await Promise.all([
    db.select({ s: articles.status, n: sql<number>`count(*)::int` }).from(articles).groupBy(articles.status),
    db.select({ n: sql<number>`count(distinct ${commentReports.commentId})::int` }).from(commentReports),
    db.select({ id: articles.id, title: articles.title, topic: articles.topicSlug, at: articles.submittedAt, author: sql<string | null>`coalesce(${profiles.displayName}, ${profiles.name})` })
      .from(articles).leftJoin(profiles, eq(profiles.userId, articles.authorId)).where(eq(articles.status, 'pending')).orderBy(asc(articles.submittedAt)).limit(5),
    db.select().from(auditLog).orderBy(desc(auditLog.at)).limit(8),
    storedBytes(),
  ]);
  const n = (s: string) => byStatus.find((r) => r.s === s)?.n ?? 0;
  return (
    <>
      <PageHeader title="Overview" sub="What needs you, and what happened recently." actions={<Link className="adm-btn primary" href={`${b}/queue`}>Open review queue</Link>} />
      <div className="adm-stats">
        <StatCard label="Awaiting review" value={n('pending')} href={`${b}/queue`} tone={n('pending') ? 'warn' : undefined} />
        <StatCard label="Reported comments" value={reported.n} href={`${b}/comments?tab=reported`} tone={reported.n ? 'warn' : undefined} />
        <StatCard label="Published" value={n('published')} href={`${b}/articles?status=published`} tone="ok" />
        <StatCard label="Drafts" value={n('draft')} href={`${b}/articles?status=draft`} />
        <StatCard label="Sent back" value={n('rejected')} href={`${b}/articles?status=rejected`} />
        <StatCard label="Image storage" value={`${(bytes / 1e6).toFixed(0)} MB`} href={`${b}/logs`} />
      </div>
      <div className="adm-cols">
        <section className="adm-card"><h2>Waiting longest</h2>
          {oldest.length === 0 ? <EmptyState title="Queue is clear" text="Nothing is waiting for review." /> : (
            <ul className="adm-list">{oldest.map((a) => (
              <li key={a.id}><span><Link href={`${b}/queue?id=${a.id}`}>{a.title}</Link><br /><span className="adm-muted">{a.author ?? 'unknown'} · {getTopic(a.topic)?.name ?? a.topic}</span></span><span className="adm-muted">{timeAgo(a.at)}</span></li>
            ))}</ul>
          )}
        </section>
        <section className="adm-card"><h2>Recent activity <Link href={`${b}/logs`}>All</Link></h2>
          <ul className="adm-list">{recent.map((r) => <li key={r.id}><span><Badge tone="">{r.action}</Badge> <span className="adm-muted">{r.target}</span></span><span className="adm-muted">{timeAgo(r.at)}</span></li>)}</ul>
        </section>
      </div>
      <p className="adm-muted" style={{ marginTop: 16 }}>Image storage cap {MAX_STORE_BYTES / 1e6} MB.</p>
    </>
  );
}
