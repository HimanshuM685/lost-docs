'use server';
import { and, eq, isNull, lt, ne, or, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { articles, auditLog, bookmarks, commentReports, comments, db, profiles, rateEvents, reactions } from '@/db/client';
import { auth } from '@/lib/auth-server';
import { removeBlob } from '@/lib/images';
import { allow } from '@/lib/ratelimit';
import { checkDisplayName, checkUsername, fmtUnlock, NAME_CHANGE_DAYS, nextNameChange } from '@/lib/profile';
import { SITE } from '@/lib/site';
import { positiveInt } from '@/lib/review';
import { revalidateAuthor } from '@/lib/revalidate';
import { audit, requireUser } from '@/lib/session';

export type ProfileState = { error?: string; ok?: boolean } | undefined;

/** Placeholder author id for published articles whose writer deleted their account. */
const DELETED_AUTHOR = 'deleted';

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

/** Erases everything we hold for the signed-in user. Needs the account email typed back. Published articles stay, detached from the author. */
export async function deleteAccount(_: ProfileState, fd: FormData): Promise<ProfileState> {
  const u = await requireUser();
  if (String(fd.get('email') ?? '').trim().toLowerCase() !== u.email.toLowerCase()) return { error: 'Type your account email exactly to confirm.' };
  if (!(await allow(u.id, 'account_delete', 3, 3600))) return { error: 'Too many attempts. Try again later.' };
  const live = await db.select({ slug: articles.slug }).from(articles).where(and(eq(articles.authorId, u.id), eq(articles.status, 'published'))).limit(200);
  const [me] = await db.select({ username: profiles.username }).from(profiles).where(eq(profiles.userId, u.id));
  // Identity first: if Neon Auth refuses, nothing local is touched and the user can retry or email us.
  const gone = await auth.deleteUser().catch((e: unknown) => ({ error: e }));
  if ((gone as { error?: unknown } | null)?.error) return { error: `Could not delete your sign-in account. Try again, or email ${SITE.email}.` };
  const mine = eq(comments.userId, u.id);
  const [, , , , , drafts] = await db.batch([
    db.delete(commentReports).where(eq(commentReports.userId, u.id)),
    // Comments that have replies are blanked, not deleted: the replies belong to other people and would cascade away.
    db.update(comments).set({ body: '[deleted]', userId: DELETED_AUTHOR }).where(and(mine, sql`exists (select 1 from comments c2 where c2.parent_id = ${comments.id})`)),
    db.delete(comments).where(mine),
    db.delete(reactions).where(eq(reactions.userId, u.id)),
    db.delete(bookmarks).where(eq(bookmarks.userId, u.id)),
    db.delete(articles).where(and(eq(articles.authorId, u.id), eq(articles.isOwnerPost, false), ne(articles.status, 'published'))).returning({ url: articles.heroUrl }),
    db.update(articles).set({ authorId: DELETED_AUTHOR }).where(and(eq(articles.authorId, u.id), eq(articles.isOwnerPost, false))),
    db.update(auditLog).set({ userId: null, ip: null, target: null }).where(eq(auditLog.userId, u.id)),
    db.delete(rateEvents).where(eq(rateEvents.subject, u.id)),
    db.delete(profiles).where(eq(profiles.userId, u.id)),
  ]);
  // Best effort after commit: the data is already gone, so a failure here must not look like a failed deletion.
  try {
    for (const d of drafts) await removeBlob(d.url);
    for (const r of live) revalidatePath(`/articles/${r.slug}`);
    revalidatePath(`/u/${u.id}`);
    if (me?.username) revalidatePath(`/u/${me.username}`);
    await audit('account_delete', 'self');
  } catch (e) { console.error('account cleanup after delete failed', e); }
  redirect('/');
}
