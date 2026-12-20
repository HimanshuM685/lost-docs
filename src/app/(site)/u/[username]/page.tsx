import type { Metadata } from 'next';
import { cache } from 'react';
import { and, eq, isNull } from 'drizzle-orm';
import { notFound, redirect } from 'next/navigation';
import { ArticleRow } from '@/components/ArticleRow';
import { AuthorAvatar } from '@/components/author-avatar';
import { db, profiles } from '@/db/client';
import { byAuthor } from '@/lib/articles';
import { usernameRe } from '@/lib/username';

export const revalidate = 300;
export const generateStaticParams = () => []; // nothing at build time, cached on first visit
const ID = /^[A-Za-z0-9_-]{1,64}$/;

/** By username. Old links used the user id and redirect; temporarily, because a username can change. The proxy lowercases usernames. Accounts being deleted give 404. */
const load = cache(async (raw: string) => {
  if (!ID.test(raw)) notFound();
  if (usernameRe.test(raw)) {
    const [p] = await db.select().from(profiles).where(and(eq(profiles.username, raw), isNull(profiles.deleteAfter)));
    if (p) return p;
  }
  const [old] = await db.select({ username: profiles.username }).from(profiles).where(and(eq(profiles.userId, raw), isNull(profiles.deleteAfter)));
  if (old?.username) redirect(`/u/${old.username}`);
  notFound();
});

type P = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await load((await params).username);
  return { title: `${p.displayName ?? p.name} (@${p.username})`, alternates: { canonical: `/u/${p.username}` } };
}

/** Public author page. Shows the chosen name first and the Google name as "AKA"; never the email. */
export default async function Author({ params }: P) {
  const p = await load((await params).username);
  const name = p.displayName ?? p.name;
  const items = await byAuthor(p.userId);
  return (
    <>
      <header className="author-head">
        <AuthorAvatar name={name} image={p.image} size="lg" />
        <div>
          <h1>{name}</h1>
          <p className="meta">@{p.username}</p>
          {p.displayName && p.displayName !== p.name && <p className="aka">AKA {p.name}</p>}
          <p className="meta">{items.length === 0 ? 'No published articles yet.' : `${items.length} published article${items.length === 1 ? '' : 's'}`}</p>
        </div>
      </header>
      {items.map((a) => <ArticleRow key={a.id} a={a} />)}
    </>
  );
}
