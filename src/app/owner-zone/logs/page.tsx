import { and, desc, eq, gt, sql } from 'drizzle-orm';
import { auditLog, db, rateEvents } from '@/db/client';
import { GLOBAL_PER_DAY, MAX_STORE_BYTES, storedBytes } from '@/lib/images';
import { requireOwner } from '@/lib/session';

export default async function Logs() {
  await requireOwner();
  const [rows, bytes, [{ n }]] = await Promise.all([
    db.select().from(auditLog).orderBy(desc(auditLog.at)).limit(300),
    storedBytes(),
    db.select({ n: sql<number>`count(*)::int` }).from(rateEvents)
      .where(and(eq(rateEvents.subject, 'global'), eq(rateEvents.key, 'blob_put'), gt(rateEvents.at, sql`now() - interval '1 day'`))),
  ]);
  return (
    <>
      <h1>Logs</h1>
      <p className="meta">Blob: {(bytes / 1e6).toFixed(1)} MB used, uploads stop at {MAX_STORE_BYTES / 1e6} MB (Hobby limit 1000 MB) · {n} uploads in last 24h (cap {GLOBAL_PER_DAY})</p>
      <table><thead><tr><th>When (UTC)</th><th>Action</th><th>Target</th><th>User id</th><th>IP</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id}><td>{r.at.toISOString().slice(0, 19).replace('T', ' ')}</td><td>{r.action}</td><td>{r.target}</td><td>{r.userId}</td><td>{r.ip}</td></tr>)}</tbody></table>
    </>
  );
}
