import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { db, profiles } from '@/db/client';
import { getUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** Public-safe view of the signed-in user for the header menu. Signed out is a normal 200 with null, and skips the auth service when there is no session cookie. */
export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  const maybe = (await cookies()).getAll().some((c) => c.name.includes('session_token'));
  const u = maybe ? await getUser() : null;
  if (!u) return Response.json(null, { headers });
  const [p] = await db.select({ displayName: profiles.displayName, username: profiles.username, deleteAfter: profiles.deleteAfter }).from(profiles).where(eq(profiles.userId, u.id));
  return Response.json({ displayName: p?.displayName ?? u.name, username: p?.username ?? null, deleteAfter: p?.deleteAfter ?? null, email: u.email, image: u.image }, { headers });
}
