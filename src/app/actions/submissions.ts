'use server';
import { put } from '@vercel/blob';
import { and, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { articles, db, topics } from '@/db/client';
import { allow } from '@/lib/ratelimit';
import { audit, userOrNull } from '@/lib/session';
import { articleInput, IMG_TYPES, MAX_IMG, slugify, suffix } from '@/lib/validate';

export type FormState = { error?: string } | undefined;

export async function saveSubmission(_: FormState, fd: FormData): Promise<FormState> {
  const u = await userOrNull();
  if (!u) redirect('/login');
  if (!u.emailVerified) return { error: 'Verify your email with your sign-in provider before submitting.' };
  const submit = fd.get('intent') === 'submit';
  if (!(await allow(u.id, submit ? 'submit' : 'draft', submit ? 5 : 30, 86400))) return { error: 'Daily limit reached. Try tomorrow.' };

  const p = articleInput.safeParse({ title: fd.get('title'), summary: fd.get('summary'), topic: fd.get('topic'), body: fd.get('body'), heroAlt: fd.get('heroAlt') ?? '' });
  if (!p.success) return { error: 'Check the fields: title 3-140, summary 10-240 characters, body up to 60,000.' };
  if (submit && p.data.body.trim().length < 300) return { error: 'Write at least 300 characters before submitting.' };
  if (!(await db.select().from(topics).where(eq(topics.slug, p.data.topic))).length) return { error: 'Pick a topic.' };

  const id = Number(fd.get('id')) || null;
  // Ownership enforced in the WHERE clause: another user's id matches nothing.
  const prev = id ? (await db.select().from(articles).where(and(eq(articles.id, id), eq(articles.authorId, u.id), eq(articles.isOwnerPost, false))))[0] : undefined;
  if (id && !prev) return { error: 'Not found.' };
  if (prev && !['draft', 'rejected'].includes(prev.status)) return { error: 'This article can no longer be edited.' };

  let heroUrl = prev?.heroUrl ?? null;
  const file = fd.get('hero');
  if (file instanceof File && file.size > 0) {
    if (!IMG_TYPES.includes(file.type) || file.size > MAX_IMG) return { error: 'Hero must be a PNG, JPEG, WebP or GIF under 4 MB.' };
    heroUrl = (await put(`hero/${suffix()}${suffix()}`, file, { access: 'public', addRandomSuffix: true, contentType: file.type })).url;
  }

  const values = {
    title: p.data.title, summary: p.data.summary, topicSlug: p.data.topic, bodyMd: p.data.body, heroUrl, heroAlt: p.data.heroAlt,
    status: submit ? ('pending' as const) : ('draft' as const), submittedAt: submit ? new Date() : null, reviewNote: null, updatedAt: new Date(),
  };
  if (prev) await db.update(articles).set(values).where(and(eq(articles.id, prev.id), eq(articles.authorId, u.id)));
  else await db.insert(articles).values({ ...values, slug: `${slugify(p.data.title)}-${suffix()}`, authorId: u.id, isOwnerPost: false });

  await audit(submit ? 'submission_submit' : 'submission_draft', p.data.title, u.id);
  revalidatePath('/account');
  redirect('/account');
}

export async function deleteDraft(fd: FormData) {
  const u = await userOrNull();
  if (!u) redirect('/login');
  await db.delete(articles).where(and(eq(articles.id, Number(fd.get('id'))), eq(articles.authorId, u.id), eq(articles.isOwnerPost, false), inArray(articles.status, ['draft', 'rejected'])));
  revalidatePath('/account');
}
