'use server';
import { put } from '@vercel/blob';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { articles, db, topics, users } from '@/db/client';
import { audit, createSession, currentUser, destroySession, requireAdmin, tooManyFailures } from '@/lib/auth';
import { decrypt } from '@/lib/crypto';
import { verifyTotp } from '@/lib/totp';

const DUMMY = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO5qHnYxgM7f3Zs3E8m3L0kZ3o1bQxYvK';
export type FormState = { error?: string } | undefined;

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get('email') ?? '').trim().toLowerCase();
  const password = String(fd.get('password') ?? '');
  const code = String(fd.get('code') ?? '');
  if (await tooManyFailures(email)) return { error: 'Too many attempts. Try again in 15 minutes.' };

  const [user] = await db.select().from(users).where(eq(users.email, email));
  const pwOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY);
  const codeOk = !user?.totpEnabled || (!!user.totpSecret && verifyTotp(decrypt(user.totpSecret), code));
  if (!user || !pwOk || !codeOk) {
    await audit('login_fail', email);
    return { error: 'Invalid credentials or code.' };
  }
  await createSession(user.id);
  await audit('login', email, user.id);
  redirect('/admin');
}

export async function logout() {
  const u = await currentUser();
  await destroySession();
  if (u) await audit('logout', u.email, u.id);
  redirect('/admin/login');
}

export async function confirmTotp(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireAdmin({ allowNo2fa: true });
  if (!user.totpSecret || !verifyTotp(decrypt(user.totpSecret), String(fd.get('code') ?? ''))) return { error: 'Wrong code. Try again.' };
  await db.update(users).set({ totpEnabled: true }).where(eq(users.id, user.id));
  await audit('2fa_enabled', user.email, user.id);
  redirect('/admin');
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export async function saveArticle(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const id = Number(fd.get('id')) || null;
  const slug = String(fd.get('slug') ?? '').trim();
  const title = String(fd.get('title') ?? '').trim();
  const summary = String(fd.get('summary') ?? '').trim();
  const topicSlug = String(fd.get('topic') ?? '');
  const publish = fd.get('status') === 'published';
  if (!title || !summary || !SLUG.test(slug)) return { error: 'Title, summary and a slug like "my-article" are required.' };
  if (!(await db.select().from(topics).where(eq(topics.slug, topicSlug))).length) return { error: 'Pick a topic.' };

  let heroUrl = String(fd.get('heroUrl') ?? '') || null;
  const file = fd.get('hero');
  if (file instanceof File && file.size > 0) {
    if (!file.type.startsWith('image/') || file.size > 4_000_000) return { error: 'Hero must be an image under 4 MB.' };
    heroUrl = (await put(`hero/${slug}-${file.name}`, file, { access: 'public', addRandomSuffix: true })).url;
  }

  const prev = id ? (await db.select().from(articles).where(eq(articles.id, id)))[0] : undefined;
  const values = {
    slug, title, summary, topicSlug, heroUrl, heroAlt: String(fd.get('heroAlt') ?? ''),
    bodyMd: String(fd.get('body') ?? ''), status: publish ? ('published' as const) : ('draft' as const),
    publishedAt: publish ? (prev?.publishedAt ?? new Date()) : null, updatedAt: new Date(),
  };
  try {
    if (prev) await db.update(articles).set(values).where(eq(articles.id, prev.id));
    else await db.insert(articles).values({ ...values, authorId: user.id });
  } catch {
    return { error: 'Could not save. Is the slug already used?' };
  }
  await audit(prev ? 'article_update' : 'article_create', slug, user.id);
  revalidatePath('/', 'layout');
  redirect('/admin/articles');
}

export async function deleteArticle(fd: FormData) {
  const user = await requireAdmin();
  const id = Number(fd.get('id'));
  const [a] = await db.delete(articles).where(eq(articles.id, id)).returning({ slug: articles.slug });
  if (a) await audit('article_delete', a.slug, user.id);
  revalidatePath('/', 'layout');
  redirect('/admin/articles');
}
