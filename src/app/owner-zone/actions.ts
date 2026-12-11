'use server';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { articles, comments, db, topics } from '@/db/client';
import { removeBlob, storeHero } from '@/lib/images';
import { audit, ownerBase, requireOwner } from '@/lib/session';
import { articleInput, slugRe } from '@/lib/validate';

export type FormState = { error?: string } | undefined;
const refresh = () => revalidatePath('/', 'layout');

export async function approve(fd: FormData) {
  const o = await requireOwner();
  const [a] = await db.update(articles).set({ status: 'published', publishedAt: new Date(), reviewNote: null, updatedAt: new Date() })
    .where(eq(articles.id, Number(fd.get('id')))).returning();
  if (a) { await audit('approve', a.slug, o.id); }
  refresh(); redirect(`${ownerBase()}/queue`);
}

export async function reject(fd: FormData) {
  const o = await requireOwner();
  const note = String(fd.get('note') ?? '').slice(0, 1000);
  const [a] = await db.update(articles).set({ status: 'rejected', reviewNote: note || 'Not a fit right now.', updatedAt: new Date() })
    .where(eq(articles.id, Number(fd.get('id')))).returning();
  if (a) { await audit('reject', a.slug, o.id); }
  refresh(); redirect(`${ownerBase()}/queue`);
}

export async function saveOwnerArticle(_: FormState, fd: FormData): Promise<FormState> {
  const o = await requireOwner();
  const id = Number(fd.get('id')) || null;
  const slug = String(fd.get('slug') ?? '').trim();
  const p = articleInput.safeParse({ title: fd.get('title'), summary: fd.get('summary'), topic: fd.get('topic'), body: fd.get('body'), heroAlt: fd.get('heroAlt') ?? '' });
  if (!p.success || !slugRe.test(slug)) return { error: 'Title, summary and a slug like "my-article" are required.' };
  if (!(await db.select().from(topics).where(eq(topics.slug, p.data.topic))).length) return { error: 'Pick a topic.' };

  const prev = id ? (await db.select().from(articles).where(eq(articles.id, id)))[0] : undefined;
  let hero = { heroUrl: prev?.heroUrl ?? null, heroBytes: prev?.heroBytes ?? 0, heroHash: prev?.heroHash ?? null };
  const file = fd.get('hero');
  if (file instanceof File && file.size > 0) {
    const r = await storeHero(file, { userId: o.id, prev: prev ? { url: prev.heroUrl, hash: prev.heroHash } : undefined });
    if ('error' in r) return { error: r.error };
    if ('url' in r) hero = { heroUrl: r.url, heroBytes: r.bytes, heroHash: r.hash };
  }
  const publish = fd.get('status') === 'published';
  const values = {
    slug, title: p.data.title, summary: p.data.summary, topicSlug: p.data.topic, bodyMd: p.data.body, ...hero, heroAlt: p.data.heroAlt,
    status: publish ? ('published' as const) : ('draft' as const), publishedAt: publish ? (prev?.publishedAt ?? new Date()) : null, updatedAt: new Date(),
  };
  try {
    if (prev) await db.update(articles).set(values).where(eq(articles.id, prev.id));
    else await db.insert(articles).values({ ...values, authorId: o.id, isOwnerPost: true });
  } catch { return { error: 'Could not save. Is the slug already used?' }; }
  await audit(prev ? 'article_update' : 'article_create', slug, o.id);
  refresh(); redirect(`${ownerBase()}/articles`);
}

export async function deleteArticle(fd: FormData) {
  const o = await requireOwner();
  const [a] = await db.delete(articles).where(eq(articles.id, Number(fd.get('id')))).returning({ slug: articles.slug, url: articles.heroUrl });
  if (a) { await removeBlob(a.url); await audit('article_delete', a.slug, o.id); }
  refresh(); redirect(`${ownerBase()}/articles`);
}

export async function setCommentStatus(fd: FormData) {
  const o = await requireOwner();
  const id = Number(fd.get('id'));
  const op = String(fd.get('op'));
  if (op === 'delete') await db.delete(comments).where(eq(comments.id, id));
  else await db.update(comments).set({ status: op === 'hide' ? 'hidden' : 'visible' }).where(eq(comments.id, id));
  await audit(`comment_${op}`, String(id), o.id);
  refresh();
}
