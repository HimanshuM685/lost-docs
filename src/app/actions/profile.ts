'use server';
import { and, eq, isNull, lt, ne, or, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { comments, db, profiles } from '@/db/client';
import { checkDisplayName, fmtUnlock, NAME_CHANGE_DAYS, nextNameChange } from '@/lib/profile';
import { SITE } from '@/lib/site';
import { positiveInt } from '@/lib/review';
import { revalidateAuthor } from '@/lib/revalidate';
import { audit, requireUser } from '@/lib/session';

export type ProfileState = { error?: string; ok?: boolean } | undefined;

const isUniqueViolation = (e: unknown) => {
  const x = e as { code?: string; cause?: { code?: string }; message?: string };
  return x?.code === '23505' || x?.cause?.code === '23505' || /profiles_display_name_lower_idx/.test(String(x?.message));
};

/** One change per 30 days, enforced in the UPDATE itself so two quick submits cannot both win. Reverting to the Google name is separate and always allowed. */
export async function saveDisplayName(_: ProfileState, fd: FormData): Promise<ProfileState> {
  const u = await requireUser();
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

export async function clearDisplayName(): Promise<ProfileState> {
  const u = await requireUser();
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
  await db.delete(comments).where(and(eq(comments.id, positiveInt(fd.get('id')) ?? -1), eq(comments.userId, u.id)));
  revalidatePath('/account');
}
