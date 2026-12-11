import Link from 'next/link';
import { desc, eq, sql } from 'drizzle-orm';
import { articles, commentReports, comments, db, profiles } from '@/db/client';
import { ownerBase, requireOwner } from '@/lib/session';
import { setCommentStatus } from '../actions';

export default async function Comments({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  await requireOwner();
  const reportedOnly = (await searchParams).filter === 'reported';
  const reports = db.select({
    commentId: commentReports.commentId,
    n: sql<number>`count(*)::int`.as('n'),
    reasons: sql<string>`string_agg(distinct ${commentReports.reason}, ', ')`.as('reasons'),
  }).from(commentReports).groupBy(commentReports.commentId).as('reports');
  const q = db.select({
    id: comments.id, body: comments.body, status: comments.status, parentId: comments.parentId,
    who: sql<string>`coalesce(${profiles.displayName}, ${profiles.name})`, email: profiles.email, title: articles.title,
    n: sql<number>`coalesce(${reports.n}, 0)`, reasons: reports.reasons,
  }).from(comments).innerJoin(articles, eq(articles.id, comments.articleId)).leftJoin(profiles, eq(profiles.userId, comments.userId))
    .leftJoin(reports, eq(reports.commentId, comments.id));
  const rows = await (reportedOnly ? q.where(sql`coalesce(${reports.n}, 0) > 0`) : q).orderBy(desc(sql`coalesce(${reports.n}, 0)`), desc(comments.createdAt)).limit(100);
  const b = ownerBase();
  return (
    <>
      <h1>Comments</h1>
      <p><Link href={`${b}/comments`}>All</Link> | <Link href={`${b}/comments?filter=reported`}>Reported</Link></p>
      <table><thead><tr><th>Article</th><th>Who</th><th>Comment</th><th>Reports</th><th>Status</th><th></th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}><td>{r.title}{r.parentId ? <><br /><small>(reply)</small></> : null}</td><td>{r.who}<br />{r.email}</td>
            <td style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{r.body}</td>
            <td>{Number(r.n) > 0 ? <>{Number(r.n)}<br /><small>{r.reasons}</small></> : '0'}</td><td>{r.status}</td>
            <td><form action={setCommentStatus} style={{ display: 'flex', gap: 4 }}><input type="hidden" name="id" value={r.id} />
              <button name="op" value={r.status === 'visible' ? 'hide' : 'show'} className="ghost">{r.status === 'visible' ? 'Hide' : 'Restore'}</button>
              <button name="op" value="delete" className="ghost">Delete</button></form></td></tr>
        ))}</tbody></table>
    </>
  );
}
