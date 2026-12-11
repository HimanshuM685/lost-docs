import { randomBytes } from 'node:crypto';
import { and, eq, gt, sql } from 'drizzle-orm';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auditLog, db, sessions, users } from '@/db/client';
import { sha256 } from './crypto';

export const COOKIE = 'ld_session';
const TTL_MS = 1000 * 60 * 60 * 12;

export async function clientInfo() {
  const h = await headers();
  return { ip: h.get('x-forwarded-for')?.split(',')[0].trim() ?? null, ua: h.get('user-agent') };
}

export async function audit(action: string, target?: string, userId?: number | null) {
  const { ip } = await clientInfo();
  await db.insert(auditLog).values({ action, target, userId: userId ?? null, ip });
}

/** 5 failed logins per 15 min per ip or email. */
export async function tooManyFailures(email: string) {
  const { ip } = await clientInfo();
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(auditLog).where(and(
    eq(auditLog.action, 'login_fail'),
    gt(auditLog.at, sql`now() - interval '15 minutes'`),
    sql`(${auditLog.ip} = ${ip} or ${auditLog.target} = ${email})`,
  ));
  return r.n >= 5;
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString('hex');
  const { ip, ua } = await clientInfo();
  await db.insert(sessions).values({ id: sha256(token), userId, expiresAt: new Date(Date.now() + TTL_MS), ip, userAgent: ua });
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: TTL_MS / 1000 });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, sha256(token)));
  jar.delete(COOKIE);
}

export async function currentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [row] = await db.select({ user: users }).from(sessions).innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date())));
  return row?.user ?? null;
}

/** Use in every admin page and server action. Forces 2FA setup before anything else. */
export async function requireAdmin({ allowNo2fa = false } = {}) {
  const user = await currentUser();
  if (!user) redirect('/admin/login');
  if (!user.totpEnabled && !allowNo2fa) redirect('/admin/setup-2fa');
  return user;
}
