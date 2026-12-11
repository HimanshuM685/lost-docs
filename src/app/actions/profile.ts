'use server';
import { and, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { comments, db, profiles } from '@/db/client';
import { checkDisplayName } from '@/lib/profile';
import { allow } from '@/lib/ratelimit';
import { SITE } from '@/lib/site';
import { audit, requireUser } from '@/lib/session';

export type ProfileState = { error?: string; ok?: boolean } | undefined;

export async function saveDisplayName(_: ProfileState, fd: FormData): Promise<ProfileState> {
  const u = await requireUser();
  const check = checkDisplayName(fd.get('name'), { isOwner: u.isOwner, ownerName: SITE.author.name });
  if (!check.ok) return { error: check.error };
  if (!(await allow(u.id, 'display_name', 5, 86400))) return { error: 'You changed your name too often today. Try tomorrow.' };
  await db.update(profiles).set({ displayName: check.name }).where(eq(profiles.userId, u.id));
  await audit('display_name', check.name, u.id);
  revalidatePath('/account');
  return { ok: true };
}

export async function clearDisplayName(): Promise<ProfileState> {
  const u = await requireUser();
  await db.update(profiles).set({ displayName: null }).where(eq(profiles.userId, u.id));
  revalidatePath('/account');
  return { ok: true };
}

/** Delete one of your own comments from the profile page. Ownership is part of the WHERE clause. */
export async function deleteMyComment(fd: FormData) {
  const u = await requireUser();
  await db.delete(comments).where(and(eq(comments.id, Number(fd.get('id'))), eq(comments.userId, u.id)));
  revalidatePath('/account');
}
