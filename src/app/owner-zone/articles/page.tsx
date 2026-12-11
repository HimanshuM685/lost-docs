import Link from 'next/link';
import { desc } from 'drizzle-orm';
import { articles, db } from '@/db/client';
import { NOTES } from '@/lib/notes';
import { ownerBase, requireOwner } from '@/lib/session';

export default async function List({ searchParams }: { searchParams: Promise<{ note?: string }> }) {
  await requireOwner();
  const note = NOTES[(await searchParams).note ?? ''];
  const b = ownerBase();
  const rows = await db.select({ id: articles.id, title: articles.title, status: articles.status, topic: articles.topicSlug, own: articles.isOwnerPost, updatedAt: articles.updatedAt })
    .from(articles).orderBy(desc(articles.updatedAt));
  return (
    <>
      <h1>Articles</h1>
      {note && <p className="err">{note}</p>}
      <p><Link href={`${b}/articles/new`}>+ New article</Link></p>
      <table><thead><tr><th>Title</th><th>Topic</th><th>Status</th><th>By</th><th>Updated</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id}><td><Link href={`${b}/articles/${r.id}`}>{r.title}</Link></td><td>{r.topic}</td><td>{r.status}</td><td>{r.own ? 'you' : 'reader'}</td><td>{r.updatedAt.toISOString().slice(0, 10)}</td></tr>)}</tbody></table>
    </>
  );
}
