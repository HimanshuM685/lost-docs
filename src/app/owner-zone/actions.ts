'use server';
import { and, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { articles, commentReports, comments, db, profiles } from '@/db/client';
import { classifyAndStore } from '@/lib/classify';
import { allow } from '@/lib/ratelimit';
import { versionIs } from '@/lib/article-version';
import { asCommentOp, backQuery, canTransition, positiveInt, statusesFor } from '@/lib/review';
import { getTopic } from '@/lib/topics';
import { prepareHero, removeBlob } from '@/lib/images';
import { checkDisplayName } from '@/lib/profile';
import { expired, purgeAccount } from '@/lib/account-delete';
import { SITE } from '@/lib/site';
import { audit, ownerBase, requireOwner } from '@/lib/session';
import { slugRe } from '@/lib/slug';
import { articleInput } from '@/lib/validate';

export type FormState = { error?: string } | undefined;
/** Public content changed: drop every cached page. */
const refresh = () => revalidatePath('/', 'layout');
/** Only the dashboard changed. Public pages stay cached; comments load from their own short-lived API. */
const refreshOwner = () => revalidatePath('/owner-zone', 'layout');

/** Back to the queue, keeping the owner's filters (`back` is sanitised by backQuery) plus any extra params. */
function toQueue(back: unknown, extra: Record<string, string> = {}, hash = ''): never {
  const u = new URLSearchParams(backQuery(back));
  for (const [k, v] of Object.entries(extra)) u.set(k, v);
  return redirect(`${ownerBase()}/queue${u.size ? `?${u}` : ''}${hash}`);
}

/** Moves one pending article. Status and version sit in the WHERE clause, so a stale tab, a forged POST or an author edit made after the owner opened it changes nothing. */
async function decide(o: { id: string }, fd: FormData, d: 'approve' | 'rewrite' | 'reject') {
  const id = positiveInt(fd.get('id'));
  const v = String(fd.get('v') ?? '');
  const back = fd.get('back');
  const note = String(fd.get('note') ?? '').trim().slice(0, 1000);
  if (!id || !v) return toQueue(back, { done: 'invalid' });
  const set = d === 'approve'
    ? { status: 'published' as const, publishedAt: new Date(), reviewNote: null, updatedAt: new Date() }
    : { status: 'rejected' as const, reviewNote: note || (d === 'rewrite' ? 'Please revise this against the writing guidelines and resubmit.' : 'Not a fit right now.'), updatedAt: new Date() };
  const [a] = await db.update(articles).set(set).where(and(eq(articles.id, id), inArray(articles.status, statusesFor(d)), versionIs(v))).returning({ slug: articles.slug });
  if (!a) {
    // Distinguish "someone decided already" from "the author changed it while you read it".
    const [now] = await db.select({ status: articles.status }).from(articles).where(eq(articles.id, id));
    return toQueue(back, now?.status === 'pending' ? { id: String(id), done: 'changed' } : { done: 'stale' });
  }
  await audit(d === 'rewrite' ? 'rewrite_requested' : d, a.slug, o.id);
  if (d === 'approve') refresh(); else refreshOwner();
  toQueue(back, { done: d });
}
export async function approve(fd: FormData) { const o = await requireOwner(); return decide(o, fd, 'approve'); }
export async function reject(fd: FormData) { const o = await requireOwner(); return decide(o, fd, 'reject'); }
export async function requestRewrite(fd: FormData) { const o = await requireOwner(); return decide(o, fd, 'rewrite'); }

export async function setTopic(fd: FormData) {
  const o = await requireOwner();
  const id = positiveInt(fd.get('id'));
  const topic = String(fd.get('topic'));
  if (!id || !getTopic(topic)) return;
  // updatedAt is left alone on purpose: it is the review version, and a topic change must not invalidate the open review page.
  const [a] = await db.update(articles).set({ topicSlug: topic })
    .where(and(eq(articles.id, id), inArray(articles.status, statusesFor('set_topic')))).returning({ slug: articles.slug });
  if (a) await audit('topic_set', `${a.slug}:${topic}`, o.id);
  refreshOwner(); // only unpublished articles reach here (see statusesFor)
}

/** On-demand AI check of one pending article. Advisory: it never changes the article's status or topic. */
export async function runAiCheck(fd: FormData) {
  const o = await requireOwner();
  const id = positiveInt(fd.get('id'));
  const back = fd.get('back');
  if (!id) return;
  const [a] = await db.select({ slug: articles.slug, status: articles.status }).from(articles).where(eq(articles.id, id));
  if (!a || !canTransition(a.status, 'run_ai')) return toQueue(back, { done: 'stale' });
  if (!(await allow(o.id, 'ai', 60, 86400))) return toQueue(back, { id: String(id), ai: 'limit' }, '#ai-check');
  const r = await classifyAndStore(id);
  await audit('ai_check', `${a.slug}:${r.ok ? 'ok' : r.why}`, o.id);
  refreshOwner();
  toQueue(back, r.ok ? { id: String(id), done: 'ai' } : { id: String(id), ai: r.why }, '#ai-check');
}

export async function saveOwnerArticle(_: FormState, fd: FormData): Promise<FormState> {
  const o = await requireOwner();
  const id = positiveInt(fd.get('id'));
  const slug = String(fd.get('slug') ?? '').trim();
  const p = articleInput.safeParse({ title: fd.get('title'), summary: fd.get('summary'), topic: fd.get('topic'), body: fd.get('body'), heroAlt: fd.get('heroAlt') ?? '' });
  if (!p.success || !slugRe.test(slug)) return { error: 'Title, summary and a slug like "my-article" are required.' };
  if (!getTopic(p.data.topic)) return { error: 'Pick a topic.' };

  const prev = id ? (await db.select().from(articles).where(eq(articles.id, id)))[0] : undefined;
  const file = fd.get('hero');
  const h = file instanceof File && file.size > 0
    ? await prepareHero(file, { userId: o.id, owner: true, prev: prev ? { url: prev.heroUrl, hash: prev.heroHash } : undefined })
    : {};
  // 'keep' (plain save / Ctrl+S) never changes an existing article's status; only Publish and Unpublish do.
  const st = fd.get('status');
  const publish = st === 'published' || (st === 'keep' && prev?.status === 'published');
  const keepOther = st === 'keep' && prev && prev.status !== 'published';
  const values = {
    slug, title: p.data.title, summary: p.data.summary, topicSlug: p.data.topic, bodyMd: p.data.body, ...(h.hero ?? {}), heroAlt: p.data.heroAlt,
    ...(keepOther ? {} : { status: publish ? ('published' as const) : ('draft' as const), publishedAt: publish ? (prev?.publishedAt ?? new Date()) : null }), updatedAt: new Date(),
  };
  try {
    if (prev) await db.update(articles).set(values).where(eq(articles.id, prev.id));
    else await db.insert(articles).values({ ...values, authorId: o.id, isOwnerPost: true });
  } catch {
    if (h.hero) await removeBlob(h.hero.heroUrl);
    return { error: 'Could not save. Is the slug already used?' };
  }
  if (h.hero && prev?.heroUrl) await removeBlob(prev.heroUrl);
  await audit(prev ? 'article_update' : 'article_create', slug, o.id);
  refresh(); redirect(`${ownerBase()}/articles${h.note ? `?note=${h.note}` : ''}`);
}

export async function deleteArticle(fd: FormData) {
  const o = await requireOwner();
  const id = positiveInt(fd.get('id'));
  if (!id) return;
  const [a] = await db.delete(articles).where(eq(articles.id, id)).returning({ slug: articles.slug, url: articles.heroUrl });
  if (a) { await removeBlob(a.url); await audit('article_delete', a.slug, o.id); }
  refresh(); redirect(`${ownerBase()}/articles`);
}

export async function setCommentStatus(fd: FormData) {
  const o = await requireOwner();
  const id = positiveInt(fd.get('id'));
  const op = asCommentOp(fd.get('op'));
  if (!id || !op) return;
  if (op === 'delete') await db.delete(comments).where(eq(comments.id, id));
  else {
    await db.update(comments).set({ status: op === 'hide' ? 'hidden' : 'visible' }).where(eq(comments.id, id));
    // Acting on a comment resolves its reports (the audit log keeps the action); a restored comment starts clean.
    await db.delete(commentReports).where(eq(commentReports.commentId, id));
  }
  await audit(`comment_${op}`, String(id), o.id);
  refreshOwner();
}

/** Permanently deletes accounts whose 14 days are over, 50 per click. */
export async function purgeExpiredAccounts() {
  const o = await requireOwner();
  const due = await db.select({ id: profiles.userId }).from(profiles).where(expired).limit(50);
  let purged = 0, identityLeft = 0;
  for (const p of due) {
    const r = await purgeAccount(p.id);
    if (r.purged) purged++;
    if (!r.identityRemoved) identityLeft++;
  }
  await audit('accounts_purged', `${purged}${identityLeft ? `, ${identityLeft} sign-in identities left` : ''}`, o.id);
  refresh();
  redirect(`${ownerBase()}?purged=${purged}&left=${identityLeft}`);
}

/** Remove an offensive username. Clears the 30-day lock, so the user is asked to pick a new one on their next visit. */
export async function resetUsername(fd: FormData) {
  const o = await requireOwner();
  const uid = String(fd.get('userId') ?? '');
  const rows = await db.update(profiles).set({ username: null, usernameChangedAt: null }).where(eq(profiles.userId, uid)).returning({ id: profiles.userId });
  if (rows.length) { await audit('username_reset', uid, o.id); refresh(); }
  redirect(`${ownerBase()}/comments?msg=${rows.length ? 'username-reset' : 'invalid'}`);
}

/**
 * Moderate a chosen name: set a replacement, or leave `name` empty to switch the user back to their Google name.
 * Either starts the user's 30-day lock (nameChangedAt = now) so a bad name cannot be restored straight away.
 */
export async function moderateName(fd: FormData) {
  const o = await requireOwner();
  const uid = String(fd.get('userId') ?? '');
  const back = `${ownerBase()}/comments`;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(uid)) return redirect(`${back}?msg=invalid`);
  const raw = fd.get('reset') ? '' : String(fd.get('name') ?? '').trim(); // the reset button wins over any typed name
  let displayName: string | null = null;
  if (raw) {
    const c = checkDisplayName(raw, { isOwner: false, ownerName: SITE.author.name });
    if (!c.ok) return redirect(`${back}?msg=name-invalid`);
    displayName = c.name;
  }
  try {
    const rows = await db.update(profiles).set({ displayName, nameChangedAt: new Date() }).where(eq(profiles.userId, uid)).returning({ id: profiles.userId });
    if (!rows.length) return redirect(`${back}?msg=invalid`);
  } catch (e) {
    if (/profiles_display_name_lower_idx|23505/.test(String((e as Error)?.message) + String((e as { code?: string })?.code))) return redirect(`${back}?msg=name-taken`);
    throw e;
  }
  // The name reports were about the old name: they are resolved.
  await db.delete(commentReports).where(and(eq(commentReports.reason, 'username'), inArray(commentReports.commentId, db.select({ id: comments.id }).from(comments).where(eq(comments.userId, uid)))));
  await audit(displayName ? 'name_set' : 'name_reset', `${uid}${displayName ? `:${displayName}` : ''}`, o.id);
  refresh();
  redirect(`${back}?msg=${displayName ? 'name-set' : 'name-reset'}`);
}
