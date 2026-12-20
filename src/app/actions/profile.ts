'use server';
import { and, eq, gt, isNull, lt, ne, or, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { comments, db, profiles } from '@/db/client';
import { DELETE_PHRASE, emailMatches, GRACE_DAYS, phraseMatches } from '@/lib/account-state';
import { allow } from '@/lib/ratelimit';
import { checkDisplayName, checkUsername, fmtUnlock, NAME_CHANGE_DAYS, nextNameChange } from '@/lib/profile';
import { SITE } from '@/lib/site';
import { positiveInt } from '@/lib/review';
import { revalidateAuthor } from '@/lib/revalidate';
import { audit, getUser, requireUser } from '@/lib/session';

export type ProfileState = { error?: string; ok?: boolean } | undefined;

const isUniqueViolation = (e: unknown) => {
  const x = e as { code?: string; cause?: { code?: string }; message?: string };
  return x?.code === '23505' || x?.cause?.code === '23505' || /profiles_(display_name_lower|username)_idx/.test(String(x?.message));
};

/** One change per 30 days, enforced in the UPDATE itself so two quick submits cannot both win. Reverting to the Google name is separate and always allowed. */
export async function saveDisplayName(_: ProfileState, fd: FormData): Promise<ProfileState> {
  const u = await requireUser();
  if (!(await allow(u.id, 'profile_write', 60, 3600))) return { error: 'Too many changes. Try again later.' };
  const check = checkDisplayName(fd.get('name'), { isOwner: u.isOwner, ownerName: SITE.author.name });
  if (!check.ok) return { error: check.error };
  const [me] = await db.select({ chosen: profiles.displayName, at: profiles.nameChangedAt }).from(profiles).where(eq(profiles.userId, u.id));
  if (me?.chosen === check.name) return { ok: true };
  // Someone else's Google name is off limits too: it would let a pseudonym pass as that person.
  const [clash] = await db.select({ id: profiles.userId }).from(profiles).where(and(ne(profiles.userId, u.id), sql`lower(${profiles.name}) = lower(${check.name})`)).limit(1);
  if (clash) return { error: 'That name is taken. Pick another.' };
  try {
    const rows = await db.update(profiles).set({ displayName: check.name, nameChangedAt: new Date() })
      .where(and(eq(profiles.userId, u.id), or(isNull(profiles.nameChangedAt), lt(profiles.nameChangedAt, sql`now() - interval '30 days'`)))).returning({ id: profiles.userId });
    if (!rows.length) {
      const nx = nextNameChange(me?.at);
      return { error: nx.unlocksAt ? `You can change your name once every ${NAME_CHANGE_DAYS} days. Next change: ${fmtUnlock(nx.unlocksAt)}.` : 'Could not save. Try again.' };
    }
  } catch (e) {
    if (isUniqueViolation(e)) return { error: 'That name is taken. Pick another.' };
    throw e;
  }
  await audit('display_name', check.name, u.id);
  revalidatePath('/account');
  await revalidateAuthor(u.id);
  return { ok: true };
}

/** Same rules as saveDisplayName: one change per 30 days, and the unique index settles two people claiming one username. */
export async function saveUsername(_: ProfileState, fd: FormData): Promise<ProfileState> {
  const u = await requireUser();
  if (!(await allow(u.id, 'profile_write', 60, 3600))) return { error: 'Too many changes. Try again later.' };
  const check = checkUsername(fd.get('username'), { isOwner: u.isOwner, ownerName: SITE.author.name });
  if (!check.ok) return { error: check.error };
  const [me] = await db.select({ username: profiles.username, at: profiles.usernameChangedAt }).from(profiles).where(eq(profiles.userId, u.id));
  if (me?.username === check.name) return { ok: true };
  try {
    const rows = await db.update(profiles).set({ username: check.name, usernameChangedAt: new Date() })
      .where(and(eq(profiles.userId, u.id), or(isNull(profiles.usernameChangedAt), lt(profiles.usernameChangedAt, sql`now() - interval '30 days'`)))).returning({ id: profiles.userId });
    if (!rows.length) {
      const nx = nextNameChange(me?.at);
      return { error: nx.unlocksAt ? `You can change your username once every ${NAME_CHANGE_DAYS} days. Next change: ${fmtUnlock(nx.unlocksAt)}.` : 'Could not save. Try again.' };
    }
  } catch (e) {
    if (isUniqueViolation(e)) return { error: 'That username is taken. Pick another.' };
    throw e;
  }
  await audit('username', check.name, u.id);
  revalidatePath('/account');
  await revalidateAuthor(u.id, me?.username);
  return { ok: true };
}

export async function clearDisplayName(): Promise<ProfileState> {
  const u = await requireUser();
  if (!(await allow(u.id, 'profile_write', 60, 3600))) return { error: 'Too many changes. Try again later.' };
  // Going back to the Google name is always allowed and does not touch nameChangedAt, so it cannot be used to dodge the 30 days.
  await db.update(profiles).set({ displayName: null }).where(eq(profiles.userId, u.id));
  await audit('display_name_reset', 'self', u.id);
  revalidatePath('/account');
  await revalidateAuthor(u.id);
  return { ok: true };
}

/** Delete one of your own comments from the profile page. Ownership is part of the WHERE clause. */
export async function deleteMyComment(fd: FormData) {
  const u = await requireUser();
  if (!(await allow(u.id, 'profile_write', 60, 3600))) redirect('/account?note=slow-down');
  const gone = await db.delete(comments).where(and(eq(comments.id, positiveInt(fd.get('id')) ?? -1), eq(comments.userId, u.id))).returning({ id: comments.id });
  if (gone.length) await audit('comment_delete', String(gone[0].id), u.id);
  revalidatePath('/account');
}

/** Starts the 14-day grace period. Needs the account email and the phrase typed back; both are checked again here. */
export async function requestDeletion(_: ProfileState, fd: FormData): Promise<ProfileState> {
  const u = await requireUser();
  if (u.isOwner) return { error: 'The owner account cannot be deleted from here.' };
  if (!emailMatches(fd.get('email'), u.email)) return { error: 'Type your account email exactly to confirm.' };
  if (!phraseMatches(fd.get('phrase'))) return { error: `Type "${DELETE_PHRASE}" to confirm.` };
  if (!(await allow(u.id, 'account_delete', 3, 3600))) return { error: 'Too many attempts. Try again later.' };
  await db.update(profiles).set({ deleteAfter: sql`now() + make_interval(days => ${GRACE_DAYS})` }).where(eq(profiles.userId, u.id));
  await audit('account_delete_requested', 'self', u.id);
  await revalidateAuthor(u.id);
  return { ok: true };
}

/** Cancels a requested deletion, only while the 14 days are still running. Uses getUser: requireUser turns pending accounts away. */
export async function restoreAccount(): Promise<ProfileState> {
  const u = await getUser();
  if (!u) return { error: 'Sign in again to restore your account.' };
  const rows = await db.update(profiles).set({ deleteAfter: null }).where(and(eq(profiles.userId, u.id), gt(profiles.deleteAfter, sql`now()`))).returning({ id: profiles.userId });
  if (!rows.length) return { error: 'This account can no longer be restored.' };
  await audit('account_restored', 'self', u.id);
  await revalidateAuthor(u.id);
  return { ok: true };
}
