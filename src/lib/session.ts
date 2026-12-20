import { eq, sql } from 'drizzle-orm';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { auditLog, db, profiles } from '@/db/client';
import { accountState } from './account-state';
import { auth } from './auth-server';
import { allow } from './ratelimit';
import { pickIp } from './ip';
import { isOwnerUser, ownerPathOk } from './roles';

export type SessionUser = { id: string; email: string; name: string; image: string | null; emailVerified: boolean; isOwner: boolean };

export async function clientIp() {
  return pickIp(await headers(), !!process.env.VERCEL);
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

/** Keeps display name in our own table so public pages never depend on Neon Auth's schema. Returns true when the account is active (not being deleted). */
async function syncProfile(u: SessionUser): Promise<boolean> {
  const [, [p]] = await Promise.all([db.insert(profiles).values({ userId: u.id, name: u.name, email: u.email, image: u.image })
    .onConflictDoUpdate({ target: profiles.userId, set: { name: u.name, email: u.email, image: u.image, updatedAt: sql`now()` },
      // Runs on every signed-in action, so skip the write when nothing changed.
      setWhere: sql`(${profiles.name}, ${profiles.email}, ${profiles.image}) is distinct from (excluded.name, excluded.email, excluded.image)` }),
    db.select({ deleteAfter: profiles.deleteAfter }).from(profiles).where(eq(profiles.userId, u.id))]);
  return accountState(p?.deleteAfter) === 'active';
}

/** For pages: redirects to /login when signed out, and home when the account is being deleted (the popup there offers Restore). */
export async function requireUser(): Promise<SessionUser> {
  const u = await getUser();
  if (!u) redirect('/login');
  if (!(await syncProfile(u))) redirect('/');
  return u;
}

/** For server actions that return {error} instead of redirecting. An account being deleted counts as signed out. */
export async function userOrNull(): Promise<SessionUser | null> {
  const u = await getUser();
  return u && (await syncProfile(u)) ? u : null;
}

/** Every owner page AND owner action. Anyone else gets a plain 404 and a log row. */
export async function requireOwner(): Promise<SessionUser> {
  const u = await getUser();
  if (!u || !u.isOwner) {
    // Capped per IP so probing cannot flood the audit log.
    if (await allow((await clientIp()) ?? 'unknown', 'owner_probe', 20, 3600).catch(() => false)) await audit('owner_probe', u?.email ?? 'anonymous', u?.id).catch(() => {});
    notFound();
  }
  return u;
}

export function ownerBase() {
  const p = process.env.OWNER_PATH;
  if (!ownerPathOk(p)) throw new Error('OWNER_PATH is missing or shorter than 16 characters');
  return `/${p}`;
}
export const nameOf = async (id: string) => (await db.select().from(profiles).where(eq(profiles.userId, id)))[0]?.name;
