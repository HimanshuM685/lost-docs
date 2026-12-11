import { and, desc, eq, gt, sql } from 'drizzle-orm';
import { auditLog, db, rateEvents } from '@/db/client';
import { EmptyState, PageHeader, Pager, StatCard } from '@/components/admin';
import { GLOBAL_PER_DAY, MAX_STORE_BYTES, storedBytes } from '@/lib/images';
import { pageInfo } from '@/lib/paginate';
import { flat } from '@/lib/params';
import { ownerBase, requireOwner } from '@/lib/session';

const PER = 50;

export default async function Logs({ searchParams }: { searchParams: Promise<Record<'action' | 'page', string | string[] | undefined>> }) {
  await requireOwner();
  const sp = flat(await searchParams);
  const b = ownerBase();
  const action = (sp.action ?? '').trim().slice(0, 60) || undefined;
  const where = action ? eq(auditLog.action, action) : undefined;
  const [actions, bytes, [{ n }], [{ total }]] = await Promise.all([
    db.select({ a: auditLog.action }).from(auditLog).groupBy(auditLog.action).orderBy(auditLog.action),
    storedBytes(),
    db.select({ n: sql<number>`count(*)::int` }).from(rateEvents).where(and(eq(rateEvents.subject, 'global'), eq(rateEvents.key, 'blob_put'), gt(rateEvents.at, sql`now() - interval '1 day'`))),
    db.select({ total: sql<number>`count(*)::int` }).from(auditLog).where(where),
  ]);
  const pg = pageInfo(total, sp.page, PER);
  const rows = await db.select().from(auditLog).where(where).orderBy(desc(auditLog.at)).limit(PER).offset(pg.offset);
  return (
    <>
      <PageHeader title="Activity log" sub="Every owner action, sign-in probe and submission, newest first." />
      <div className="adm-stats">
        <StatCard label={`Image storage (cap ${MAX_STORE_BYTES / 1e6} MB)`} value={`${(bytes / 1e6).toFixed(1)} MB`} />
        <StatCard label={`Uploads in 24h (cap ${GLOBAL_PER_DAY})`} value={n} />
      </div>
      <div className="adm-toolbar">
        <form style={{ display: 'flex', gap: 6 }}>
          <select name="action" defaultValue={action ?? ''} aria-label="Action"><option value="">All actions</option>{actions.map((a) => <option key={a.a} value={a.a}>{a.a}</option>)}</select>
          <button className="adm-btn">Filter</button>
        </form>
      </div>
      {rows.length === 0 ? <EmptyState title="No entries" /> : (
        <div className="adm-table-wrap"><table className="adm-table">
          <thead><tr><th>When (UTC)</th><th>Action</th><th>Target</th><th>User</th><th>IP</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td className="muted">{r.at.toISOString().slice(0, 19).replace('T', ' ')}</td><td>{r.action}</td><td className="wrap">{r.target}</td><td className="muted">{r.userId}</td><td className="muted">{r.ip}</td></tr>)}</tbody>
        </table></div>
      )}
      <Pager total={total} raw={sp.page} perPage={PER} base={`${b}/logs`} params={{ action }} />
    </>
  );
}
