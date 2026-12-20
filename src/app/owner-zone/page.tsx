import Link from 'next/link';
import { asc, count, desc, eq, sql } from 'drizzle-orm';
import { articles, auditLog, db, profiles } from '@/db/client';
import { Badge, EmptyState, PageHeader, StatCard } from '@/components/admin';
import { ConfirmButton } from '@/components/admin-confirm';
import { expired } from '@/lib/account-delete';
import { purgeExpiredAccounts } from './actions';
import { adminStats } from '@/lib/admin-stats';
import { storedBytes, MAX_STORE_BYTES } from '@/lib/images';
import { ownerBase, requireOwner } from '@/lib/session';
import { timeAgo } from '@/lib/time';
import { getTopic } from '@/lib/topics';

export default async function Overview({ searchParams }: { searchParams: Promise<{ purged?: string; left?: string }> }) {
  await requireOwner();
  const b = ownerBase();
  const sp = await searchParams;
  const purged = Number(sp.purged), left = Number(sp.left);
  const [stats, oldest, recent, bytes, [due]] = await Promise.all([
    adminStats(),
    db.select({ id: articles.id, title: articles.title, topic: articles.topicSlug, at: articles.submittedAt, author: sql<string | null>`coalesce(${profiles.displayName}, ${profiles.name})` })
      .from(articles).leftJoin(profiles, eq(profiles.userId, articles.authorId)).where(eq(articles.status, 'pending')).orderBy(asc(articles.submittedAt)).limit(5),
    db.select().from(auditLog).orderBy(desc(auditLog.at)).limit(8),
    storedBytes(),
    db.select({ n: count() }).from(profiles).where(expired),
  ]);
  const { n, reported } = stats;
  return (
    <>
      <PageHeader title="Overview" sub="What needs you, and what happened recently." actions={<Link className="adm-btn primary" href={`${b}/queue`}>Open review queue</Link>} />
      {Number.isInteger(purged) && sp.purged !== undefined && <p className="adm-notice" role="status">
        Deleted {purged} expired account{purged === 1 ? '' : 's'}.{left > 0 ? ` ${left} sign-in identit${left === 1 ? 'y was' : 'ies were'} not removed from Neon Auth: delete them in the Neon console (Auth, Users).` : ''}</p>}
      <div className="adm-stats">
        <StatCard label="Awaiting review" value={n('pending')} href={`${b}/queue`} tone={n('pending') ? 'warn' : undefined} />
        <StatCard label="Reported comments" value={reported} href={`${b}/comments?tab=reported`} tone={reported ? 'warn' : undefined} />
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
      <section className="adm-card" style={{ marginTop: 16 }}><h2>Account deletions</h2>
        {due.n === 0 ? <p className="adm-muted">No accounts are past their 14 days.</p> : (
          <form action={purgeExpiredAccounts} className="adm-actions">
            <span>{due.n} account{due.n === 1 ? ' is' : 's are'} past the 14 days.</span>
            <ConfirmButton message={`Permanently delete ${Math.min(due.n, 50)} account${due.n === 1 ? '' : 's'}? This cannot be undone.`}>Delete {Math.min(due.n, 50)} expired account{due.n === 1 ? '' : 's'}</ConfirmButton>
          </form>
        )}
      </section>
      <p className="adm-muted" style={{ marginTop: 16 }}>Image storage cap {MAX_STORE_BYTES / 1e6} MB.</p>
    </>
  );
}
