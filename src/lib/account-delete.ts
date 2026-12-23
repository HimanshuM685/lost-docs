import { and, eq, isNotNull, lt, ne, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { articles, auditLog, bookmarks, commentReports, comments, db, profiles, rateEvents, reactions } from '@/db/client';
import { auth } from './auth-server';
import { removeBlob } from './images';

/** Placeholder author id for content kept after its writer's account is deleted. */
export const DELETED_AUTHOR = 'deleted';

/** Accounts past their 14 days. Only these may be purged. */
export const expired = and(isNotNull(profiles.deleteAfter), lt(profiles.deleteAfter, sql`now()`));

/**
 * Erases everything we hold for one account whose grace period is over. Published articles stay, detached from the author.
 * Returns whether it purged anything (no: the user restored the account first), and whether the Neon Auth sign-in identity
 * was removed too (needs the owner's session to have the admin role).
 */
export async function purgeAccount(uid: string): Promise<{ purged: boolean; identityRemoved: boolean }> {
  const live = await db.select({ slug: articles.slug }).from(articles).where(and(eq(articles.authorId, uid), eq(articles.status, 'published'))).limit(200);
  const [me] = await db.select({ username: profiles.username }).from(profiles).where(eq(profiles.userId, uid));
  const mine = eq(comments.userId, uid);
  // One transaction. The row lock makes a concurrent restore wait, and every statement re-checks that the account is still
  // expired, so a restore that landed first leaves everything untouched.
  const due = sql`exists (select 1 from ${profiles} where ${profiles.userId} = ${uid} and ${expired})`;
  const [, , , , , , drafts, , , , gone] = await db.batch([
    db.select({ id: profiles.userId }).from(profiles).where(and(eq(profiles.userId, uid), expired)).for('update'),
    db.delete(commentReports).where(and(eq(commentReports.userId, uid), due)),
    // Comments that have replies are blanked, not deleted: the replies belong to other people and would cascade away.
    db.update(comments).set({ body: '[deleted]', userId: DELETED_AUTHOR }).where(and(mine, due, sql`exists (select 1 from comments c2 where c2.parent_id = ${comments.id})`)),
    db.delete(comments).where(and(mine, due)),
    db.delete(reactions).where(and(eq(reactions.userId, uid), due)),
    db.delete(bookmarks).where(and(eq(bookmarks.userId, uid), due)),
    db.delete(articles).where(and(eq(articles.authorId, uid), eq(articles.isOwnerPost, false), ne(articles.status, 'published'), due)).returning({ url: articles.heroUrl }),
    db.update(articles).set({ authorId: DELETED_AUTHOR }).where(and(eq(articles.authorId, uid), eq(articles.isOwnerPost, false), due)),
    db.update(auditLog).set({ userId: null, ip: null, target: null }).where(and(eq(auditLog.userId, uid), due)),
    db.delete(rateEvents).where(and(eq(rateEvents.subject, uid), due)),
    db.delete(profiles).where(and(eq(profiles.userId, uid), expired)).returning({ id: profiles.userId }),
  ]);
  if (!gone.length) return { purged: false, identityRemoved: true }; // restored in time: nothing was touched
  // The admin endpoints are mounted at runtime but missing from @neon/auth's server types.
  const admin = (auth as unknown as { admin: { removeUser: (b: { userId: string }) => Promise<{ error?: unknown } | null> } }).admin;
  const r = await admin.removeUser({ userId: uid }).catch((e: unknown) => ({ error: e }));
  const identityRemoved = !(r as { error?: unknown } | null)?.error;
  if (!identityRemoved) console.error('Neon Auth removeUser refused', uid, (r as { error?: unknown }).error);
  // Best effort after commit: the data is already gone, so a failure here must not look like a failed deletion.
  try {
    for (const d of drafts) await removeBlob(d.url);
    for (const x of live) revalidatePath(`/articles/${x.slug}`);
    revalidatePath(`/u/${uid}`);
    if (me?.username) revalidatePath(`/u/${me.username}`);
  } catch (e) { console.error('cleanup after purge failed', e); }
  return { purged: true, identityRemoved };
}
