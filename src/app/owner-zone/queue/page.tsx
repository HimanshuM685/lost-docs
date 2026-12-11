import { asc, eq, sql } from 'drizzle-orm';
import { articles, db, profiles } from '@/db/client';
import { renderMarkdown } from '@/lib/markdown';
import { requireOwner } from '@/lib/session';
import { approve, reject } from '../actions';

export default async function Queue() {
  await requireOwner();
  const rows = await db.select({ a: articles, author: sql<string | null>`coalesce(${profiles.displayName}, ${profiles.name})`, email: profiles.email }).from(articles)
    .leftJoin(profiles, eq(profiles.userId, articles.authorId)).where(eq(articles.status, 'pending')).orderBy(asc(articles.submittedAt));
  const rendered = await Promise.all(rows.map((r) => renderMarkdown(r.a.bodyMd, { trusted: false, ads: false })));
  return (
    <>
      <h1>Review queue ({rows.length})</h1>
      {rows.length === 0 && <p>Nothing waiting.</p>}
      {rows.map((r, i) => (
        <div key={r.a.id} style={{ borderTop: '1px solid var(--rule)', padding: '16px 0' }}>
          <h2 style={{ fontSize: 22 }}>{r.a.title}</h2>
          <p>{r.a.summary} <span className="meta">by {r.author ?? 'unknown'} ({r.email ?? 'no email'}) · {r.a.topicSlug}</span></p>
          <details><summary>Preview (sanitized, as readers will see it)</summary><div className="preview prose" dangerouslySetInnerHTML={{ __html: rendered[i].html }} /></details>
          <div style={{ display: 'flex', gap: 24, marginTop: 12, flexWrap: 'wrap' }}>
            <form action={approve}><input type="hidden" name="id" value={r.a.id} /><button>Approve and publish</button></form>
            <form action={reject}><input type="hidden" name="id" value={r.a.id} /><input name="note" placeholder="Reason (shown to author on their account)" maxLength={1000} /><button className="ghost">Reject</button></form>
          </div>
        </div>
      ))}
    </>
  );
}
