import { desc, eq } from 'drizzle-orm';
import { auditLog, db, users } from '@/db/client';
import { requireAdmin } from '@/lib/auth';

export default async function Logs() {
  await requireAdmin();
  const rows = await db.select({ at: auditLog.at, action: auditLog.action, target: auditLog.target, ip: auditLog.ip, email: users.email })
    .from(auditLog).leftJoin(users, eq(users.id, auditLog.userId)).orderBy(desc(auditLog.at)).limit(200);
  return (
    <>
      <h1>Logs</h1>
      <table><thead><tr><th>When (UTC)</th><th>Action</th><th>Target</th><th>User</th><th>IP</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><td>{r.at.toISOString().slice(0, 19).replace('T', ' ')}</td><td>{r.action}</td><td>{r.target}</td><td>{r.email}</td><td>{r.ip}</td></tr>)}</tbody></table>
    </>
  );
}
