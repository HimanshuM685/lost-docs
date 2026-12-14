import { sql } from 'drizzle-orm';
import { db } from '@/db/client';

export const dynamic = 'force-dynamic';

/** Uptime probe: 200 when the database answers, 503 otherwise. Reveals nothing else. */
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true }, { headers });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers });
  }
}
