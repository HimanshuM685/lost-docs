'use server';
import { and, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { articles, db, topics } from '@/db/client';
import { prepareHero, removeBlob } from '@/lib/images';
import { renderMarkdown } from '@/lib/markdown';
import { LIMITS } from '@/lib/guidelines';
import { allow } from '@/lib/ratelimit';
import { AUTHOR_EDITABLE, positiveInt } from '@/lib/review';
import { audit, userOrNull } from '@/lib/session';
import { slugify, suffix } from '@/lib/slug';
import { articleInput } from '@/lib/validate';

export type FormState = { error?: string } | undefined;

export async function saveSubmission(_: FormState, fd: FormData): Promise<FormState> {
  const u = await userOrNull();
  if (!u) redirect('/login');
  if (!u.emailVerified) return { error: 'Verify your email with your sign-in provider before submitting.' };
  const submit = fd.get('intent') === 'submit';
  if (!(await allow(u.id, submit ? 'submit' : 'draft', submit ? LIMITS.submissionsPerDay : 30, 86400))) return { error: 'Daily limit reached. Try tomorrow.' };

  const p = articleInput.safeParse({ title: fd.get('title'), summary: fd.get('summary'), topic: fd.get('topic'), body: fd.get('body'), heroAlt: fd.get('heroAlt') ?? '' });
  if (!p.success) return { error: 'Check the fields: title 3-140, summary 10-240 characters, body up to 60,000.' };
  if (submit && p.data.body.trim().length < LIMITS.minChars) return { error: `Write at least ${LIMITS.minChars} characters before submitting.` };
  if (!(await db.select().from(topics).where(eq(topics.slug, p.data.topic))).length) return { error: 'Pick a topic.' };

  const rawId = String(fd.get('id') ?? '');
  const id = positiveInt(rawId);
  if (rawId && !id) return { error: 'Not found.' }; // a garbled id must not quietly create a new article
  // Ownership enforced in the WHERE clause: another user's id matches nothing.
  const prev = id ? (await db.select().from(articles).where(and(eq(articles.id, id), eq(articles.authorId, u.id), eq(articles.isOwnerPost, false))))[0] : undefined;
  if (id && !prev) return { error: 'Not found.' };
  if (prev && !(AUTHOR_EDITABLE as readonly string[]).includes(prev.status)) return { error: 'This article can no longer be edited.' };

  const file = fd.get('hero');
  const h = file instanceof File && file.size > 0
    ? await prepareHero(file, { userId: u.id, prev: prev ? { url: prev.heroUrl, hash: prev.heroHash } : undefined })
    : {};

  const values = {
    title: p.data.title, summary: p.data.summary, topicSlug: p.data.topic, bodyMd: p.data.body, ...(h.hero ?? {}), heroAlt: p.data.heroAlt,
    status: submit ? ('pending' as const) : ('draft' as const), submittedAt: submit ? new Date() : null, reviewNote: null, aiReview: null, aiReviewedAt: null, updatedAt: new Date(),
  };
  try {
    if (prev) {
      // Status in the WHERE: an owner approving at the same moment wins and this edit matches nothing.
      const upd = await db.update(articles).set(values).where(and(eq(articles.id, prev.id), eq(articles.authorId, u.id), inArray(articles.status, [...AUTHOR_EDITABLE]))).returning({ id: articles.id });
      if (!upd.length) { if (h.hero) await removeBlob(h.hero.heroUrl); return { error: 'This article was just reviewed and can no longer be edited.' }; }
    } else {
      await db.insert(articles).values({ ...values, slug: `${slugify(p.data.title)}-${suffix()}`, authorId: u.id, isOwnerPost: false });
    }
  } catch (e) {
    console.error('submission save failed', e);
    if (h.hero) await removeBlob(h.hero.heroUrl); // new blob would be orphaned
    return { error: 'Could not save right now. Your text is still in the form; try again.' };
  }
  if (h.hero && prev?.heroUrl) await removeBlob(prev.heroUrl); // only after the DB points at the new image

  await audit(submit ? 'submission_submit' : 'submission_draft', p.data.title, u.id);
  revalidatePath('/account');
  redirect(h.note ? `/account?note=${h.note}` : '/account');
}

export async function deleteDraft(fd: FormData) {
  const u = await userOrNull();
  if (!u) redirect('/login');
  const id = positiveInt(fd.get('id'));
  if (!id) return;
  if (!(await allow(u.id, 'profile_write', 60, 3600))) redirect('/account?note=slow-down');
  const gone = await db.delete(articles).where(and(eq(articles.id, id), eq(articles.authorId, u.id), eq(articles.isOwnerPost, false), inArray(articles.status, [...AUTHOR_EDITABLE]))).returning({ url: articles.heroUrl });
  for (const g of gone) await removeBlob(g.url);
  if (gone.length) await audit('submission_delete', String(id), u.id);
  revalidatePath('/account');
}

/**
 * Editor preview. Same pipeline as the public page: raw HTML is trusted only for the owner's own posts
 * (new articles in the owner editor, or an existing row with isOwnerPost). Reader articles stay sanitized.
 * Decided here from the database, never from a client flag.
 */
export async function previewMarkdown(md: string, ownerEditor = false, articleId?: number): Promise<{ html: string; limited?: boolean }> {
  const u = await userOrNull();
  if (!u) return { html: '' };
  const owner = ownerEditor && u.isOwner;
  if (!owner && !(await allow(u.id, 'preview', 120, 3600))) return { html: '', limited: true };
  let trusted = owner;
  if (owner && articleId) {
    const [a] = await db.select({ own: articles.isOwnerPost }).from(articles).where(eq(articles.id, articleId));
    trusted = !!a?.own;
  }
  return { html: (await renderMarkdown(md.slice(0, 60_000), { trusted, ads: false })).html };
}
