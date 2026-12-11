import { desc, eq, sql } from 'drizzle-orm';
import { articles, commentReports, comments, db, profiles } from '@/db/client';
import { Badge, EmptyState, PageHeader, Pager, Tabs } from '@/components/admin';
import { ConfirmButton } from '@/components/admin-confirm';
import { pageInfo } from '@/lib/paginate';
import { flat } from '@/lib/params';
import { ownerBase, requireOwner } from '@/lib/session';
import { timeAgo } from '@/lib/time';
import { setCommentStatus } from '../actions';

const PER = 30;
const TABS = ['all', 'reported', 'hidden'] as const;

export default async function Comments({ searchParams }: { searchParams: Promise<Record<'tab' | 'page', string | string[] | undefined>> }) {
  await requireOwner();
  const sp = flat(await searchParams);
  const tab = TABS.find((t) => t === sp.tab) ?? 'all';
  const b = ownerBase();
  const reports = db.select({
    commentId: commentReports.commentId,
    n: sql<number>`count(*)::int`.as('n'),
    reasons: sql<string>`string_agg(distinct ${commentReports.reason}, ', ')`.as('reasons'),
  }).from(commentReports).groupBy(commentReports.commentId).as('reports');
  const reportsN = sql<number>`coalesce(${reports.n}, 0)`;
  const hasReports = sql`coalesce(${reports.n}, 0) > 0`;
  const cond = tab === 'reported' ? hasReports : tab === 'hidden' ? eq(comments.status, 'hidden') : undefined;
  // One pass for all three tab counts; the active tab's count is the paging total.
  const [counts] = await db.select({
    all: sql<number>`count(*)::int`,
    rep: sql<number>`(count(*) filter (where ${hasReports}))::int`,
    hid: sql<number>`(count(*) filter (where ${comments.status} = 'hidden'))::int`,
  }).from(comments).leftJoin(reports, eq(reports.commentId, comments.id));
  const total = tab === 'reported' ? counts.rep : tab === 'hidden' ? counts.hid : counts.all;
  const pg = pageInfo(total, sp.page, PER);
  const rows = await db.select({
    id: comments.id, body: comments.body, status: comments.status, parentId: comments.parentId, at: comments.createdAt,
    who: sql<string>`coalesce(${profiles.displayName}, ${profiles.name})`, email: profiles.email, title: articles.title, slug: articles.slug,
    n: reportsN, reasons: reports.reasons,
  }).from(comments).innerJoin(articles, eq(articles.id, comments.articleId)).leftJoin(profiles, eq(profiles.userId, comments.userId))
    .leftJoin(reports, eq(reports.commentId, comments.id)).where(cond).orderBy(desc(reportsN), desc(comments.createdAt)).limit(PER).offset(pg.offset);

  return (
    <>
      <PageHeader title="Comments" sub="Reported comments are listed first. Three distinct reports hide a comment automatically." />
      <Tabs items={[
        { href: `${b}/comments`, label: 'All', count: counts.all, active: tab === 'all' },
        { href: `${b}/comments?tab=reported`, label: 'Reported', count: counts.rep, active: tab === 'reported' },
        { href: `${b}/comments?tab=hidden`, label: 'Hidden', count: counts.hid, active: tab === 'hidden' },
      ]} />
      {rows.length === 0 ? <EmptyState title="No comments here" text={tab === 'reported' ? 'Nothing has been reported.' : undefined} /> : (
        <div className="adm-table-wrap"><table className="adm-table">
          <thead><tr><th>Comment</th><th>Author</th><th>Article</th><th>Reports</th><th>Status</th><th></th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}>
              <td className="wrap">{r.body}{r.parentId ? <><br /><span className="muted">reply</span></> : null}</td>
              <td>{r.who}<br /><span className="muted">{r.email} · {timeAgo(r.at)}</span></td>
              <td>{r.title}</td>
              <td>{Number(r.n) > 0 ? <><b>{Number(r.n)}</b><br /><span className="muted">{r.reasons}</span></> : <span className="muted">0</span>}</td>
              <td><Badge>{r.status}</Badge></td>
              <td><form action={setCommentStatus} className="adm-actions"><input type="hidden" name="id" value={r.id} />
                <button className="adm-btn" name="op" value={r.status === 'visible' ? 'hide' : 'show'}>{r.status === 'visible' ? 'Hide' : 'Restore'}</button>
                <ConfirmButton message="Delete this comment for good?" name="op" value="delete">Delete</ConfirmButton></form></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <Pager total={total} raw={sp.page} perPage={PER} base={`${b}/comments`} params={{ tab: tab === 'all' ? undefined : tab }} />
    </>
  );
}
