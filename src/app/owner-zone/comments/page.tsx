import { desc, eq } from 'drizzle-orm';
import { articles, comments, db, profiles } from '@/db/client';
import { requireOwner } from '@/lib/session';
import { setCommentStatus } from '../actions';

export default async function Comments() {
  await requireOwner();
  const rows = await db.select({ id: comments.id, body: comments.body, status: comments.status, at: comments.createdAt, who: profiles.name, email: profiles.email, title: articles.title })
    .from(comments).innerJoin(articles, eq(articles.id, comments.articleId)).leftJoin(profiles, eq(profiles.userId, comments.userId))
    .orderBy(desc(comments.createdAt)).limit(100);
  return (
    <>
      <h1>Comments</h1>
      <table><thead><tr><th>Article</th><th>Who</th><th>Comment</th><th>Status</th><th></th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}><td>{r.title}</td><td>{r.who}<br />{r.email}</td><td style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{r.body}</td><td>{r.status}</td>
            <td><form action={setCommentStatus} style={{ display: 'flex', gap: 4 }}><input type="hidden" name="id" value={r.id} />
              <button name="op" value={r.status === 'visible' ? 'hide' : 'show'} className="ghost">{r.status === 'visible' ? 'Hide' : 'Show'}</button>
              <button name="op" value="delete" className="ghost">Delete</button></form></td></tr>
        ))}</tbody></table>
    </>
  );
}
