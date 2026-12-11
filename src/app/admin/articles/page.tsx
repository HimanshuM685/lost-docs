import Link from 'next/link';
import { desc } from 'drizzle-orm';
import { articles, db } from '@/db/client';
import { requireAdmin } from '@/lib/auth';

export default async function List() {
  await requireAdmin();
  const rows = await db.select({ id: articles.id, slug: articles.slug, title: articles.title, status: articles.status, topic: articles.topicSlug, updatedAt: articles.updatedAt })
    .from(articles).orderBy(desc(articles.updatedAt));
  return (
    <>
      <h1>Articles</h1>
      <p><Link href="/admin/articles/new">+ New article</Link></p>
      <table><thead><tr><th>Title</th><th>Topic</th><th>Status</th><th>Updated</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}><td><Link href={`/admin/articles/${r.id}`}>{r.title}</Link></td><td>{r.topic}</td><td>{r.status}</td><td>{r.updatedAt.toISOString().slice(0, 10)}</td></tr>
        ))}</tbody></table>
    </>
  );
}
