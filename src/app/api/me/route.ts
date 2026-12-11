import { eq } from 'drizzle-orm';
import { db, profiles } from '@/db/client';
import { getUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** Public-safe view of the signed-in user for the header menu. 401 when signed out. */
export async function GET() {
  const u = await getUser();
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!u) return Response.json({ error: 'unauthorized' }, { status: 401, headers });
  const [p] = await db.select({ displayName: profiles.displayName }).from(profiles).where(eq(profiles.userId, u.id));
  return Response.json({ displayName: p?.displayName ?? u.name, email: u.email, image: u.image }, { headers });
}
