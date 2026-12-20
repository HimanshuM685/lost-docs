import type { Metadata } from 'next';
import { cache } from 'react';
import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { ArticleRow } from '@/components/ArticleRow';
import { AuthorAvatar } from '@/components/author-avatar';
import { db, profiles } from '@/db/client';
import { byAuthor } from '@/lib/articles';

export const revalidate = 300;
export const generateStaticParams = () => []; // nothing at build time, cached on first visit
const ID = /^[A-Za-z0-9_-]{1,64}$/;

const load = cache(async (id: string) => (ID.test(id) ? (await db.select().from(profiles).where(eq(profiles.userId, id)))[0] : undefined));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = await load((await params).id);
  return p ? { title: p.displayName ?? p.name } : {};
}

/** Public author page. Shows the chosen name first and the Google name as "AKA"; never the email. */
export default async function Author({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await load(id);
  if (!p) notFound();
  const name = p.displayName ?? p.name;
  const items = await byAuthor(p.userId);
  return (
    <>
      <header className="author-head">
        <AuthorAvatar name={name} image={p.image} size="lg" />
        <div>
          <h1>{name}</h1>
          {p.displayName && p.displayName !== p.name && <p className="aka">AKA {p.name}</p>}
          <p className="meta">{items.length === 0 ? 'No published articles yet.' : `${items.length} published article${items.length === 1 ? '' : 's'}`}</p>
        </div>
      </header>
      {items.map((a) => <ArticleRow key={a.id} a={a} />)}
    </>
  );
}
