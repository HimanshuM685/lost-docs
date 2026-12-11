import { eq, sql } from 'drizzle-orm';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { auditLog, db, profiles } from '@/db/client';
import { auth } from './auth-server';
import { allow } from './ratelimit';
import { isOwnerUser } from './roles';

export type SessionUser = { id: string; email: string; name: string; image: string | null; emailVerified: boolean; isOwner: boolean };

export async function clientIp() {
  const h = await headers();
  // The platform-set headers cannot be forged by the client; the first x-forwarded-for hop can, so use the last one as a fallback.
  const xff = h.get('x-forwarded-for')?.split(',').map((x) => x.trim()).filter(Boolean);
  return h.get('x-vercel-forwarded-for')?.split(',')[0].trim() || h.get('x-real-ip') || xff?.at(-1) || null;
}

export async function audit(action: string, target?: string | null, userId?: string | null) {
  await db.insert(auditLog).values({ action, target: target ?? null, userId: userId ?? null, ip: await clientIp() });
}

export async function getUser(): Promise<SessionUser | null> {
  const { data } = await auth.getSession();
  const u = data?.user as { id: string; email: string; name?: string; image?: string | null; emailVerified?: boolean } | undefined;
  if (!u?.id || !u.email) return null;
  return {
    id: String(u.id), email: u.email, name: u.name || u.email.split('@')[0], image: u.image ?? null,
    emailVerified: u.emailVerified === true, isOwner: isOwnerUser(u),
  };
}

/** Keeps display name in our own table so public pages never depend on Neon Auth's schema. */
async function syncProfile(u: SessionUser) {
  await db.insert(profiles).values({ userId: u.id, name: u.name, email: u.email, image: u.image })
    .onConflictDoUpdate({ target: profiles.userId, set: { name: u.name, email: u.email, image: u.image, updatedAt: sql`now()` } });
}

/** For pages: redirects to /login when signed out. */
export async function requireUser(): Promise<SessionUser> {
  const u = await getUser();
  if (!u) redirect('/login');
  await syncProfile(u);
  return u;
}

/** For server actions that return {error} instead of redirecting. */
export async function userOrNull(): Promise<SessionUser | null> {
  const u = await getUser();
  if (u) await syncProfile(u);
  return u;
}

/** Every owner page AND owner action. Anyone else gets a plain 404 and a log row. */
export async function requireOwner(): Promise<SessionUser> {
  const u = await getUser();
  if (!u || !u.isOwner) {
    // Capped per IP so probing cannot flood the audit log.
    if (await allow(await clientIp() ?? 'unknown', 'owner_probe', 20, 3600).catch(() => false)) await audit('owner_probe', u?.email ?? 'anonymous', u?.id).catch(() => {});
    notFound();
  }
  return u;
}

export const ownerBase = () => (process.env.OWNER_PATH && process.env.OWNER_PATH.length >= 16 ? `/${process.env.OWNER_PATH}` : '/');
export const nameOf = async (id: string) => (await db.select().from(profiles).where(eq(profiles.userId, id)))[0]?.name;
