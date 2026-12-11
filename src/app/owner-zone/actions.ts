'use server';
import { and, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { articles, commentReports, comments, db, topics } from '@/db/client';
import { classifyAndStore } from '@/lib/classify';
import { allow } from '@/lib/ratelimit';
import { versionIs } from '@/lib/article-version';
import { asCommentOp, backQuery, canTransition, positiveInt, statusesFor } from '@/lib/review';
import { getTopic } from '@/lib/topics';
import { prepareHero, removeBlob } from '@/lib/images';
import { audit, ownerBase, requireOwner } from '@/lib/session';
import { slugRe } from '@/lib/slug';
import { articleInput } from '@/lib/validate';

export type FormState = { error?: string } | undefined;
const refresh = () => revalidatePath('/', 'layout');

/** Back to the queue, keeping the owner's filters (`back` is sanitised by backQuery) plus any extra params. */
function toQueue(back: unknown, extra: Record<string, string> = {}): never {
  const u = new URLSearchParams(backQuery(back));
  for (const [k, v] of Object.entries(extra)) u.set(k, v);
  return redirect(`${ownerBase()}/queue${u.size ? `?${u}` : ''}`);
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
  refresh();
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
  refresh();
}

/** On-demand AI check of one pending article. Advisory: it never changes the article's status or topic. */
export async function runAiCheck(fd: FormData) {
  const o = await requireOwner();
  const id = positiveInt(fd.get('id'));
  const back = fd.get('back');
  if (!id) return;
  const [a] = await db.select({ slug: articles.slug, status: articles.status }).from(articles).where(eq(articles.id, id));
  if (!a || !canTransition(a.status, 'run_ai')) return toQueue(back, { done: 'stale' });
  if (!(await allow(o.id, 'ai', 60, 86400))) return toQueue(back, { id: String(id), ai: 'limit' });
  const r = await classifyAndStore(id);
  await audit('ai_check', `${a.slug}:${r.ok ? 'ok' : r.why}`, o.id);
  refresh();
  toQueue(back, r.ok ? { id: String(id) } : { id: String(id), ai: r.why });
}

export async function saveOwnerArticle(_: FormState, fd: FormData): Promise<FormState> {
  const o = await requireOwner();
  const id = positiveInt(fd.get('id'));
  const slug = String(fd.get('slug') ?? '').trim();
  const p = articleInput.safeParse({ title: fd.get('title'), summary: fd.get('summary'), topic: fd.get('topic'), body: fd.get('body'), heroAlt: fd.get('heroAlt') ?? '' });
  if (!p.success || !slugRe.test(slug)) return { error: 'Title, summary and a slug like "my-article" are required.' };
  if (!(await db.select().from(topics).where(eq(topics.slug, p.data.topic))).length) return { error: 'Pick a topic.' };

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
  refresh();
}
