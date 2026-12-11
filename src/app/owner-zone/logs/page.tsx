import { desc } from 'drizzle-orm';
import { auditLog, db } from '@/db/client';
import { requireOwner } from '@/lib/session';

export default async function Logs() {
  await requireOwner();
  const rows = await db.select().from(auditLog).orderBy(desc(auditLog.at)).limit(300);
  return (
    <>
      <h1>Logs</h1>
      <table><thead><tr><th>When (UTC)</th><th>Action</th><th>Target</th><th>User id</th><th>IP</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id}><td>{r.at.toISOString().slice(0, 19).replace('T', ' ')}</td><td>{r.action}</td><td>{r.target}</td><td>{r.userId}</td><td>{r.ip}</td></tr>)}</tbody></table>
    </>
  );
}
