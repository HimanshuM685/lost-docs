import Link from 'next/link';
import { eq, sql } from 'drizzle-orm';
import { articles, commentReports, db } from '@/db/client';
import { AdminNav } from '@/components/admin-nav';
import { ownerBase, requireOwner } from '@/lib/session';

export const metadata = { title: 'Editor', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const o = await requireOwner();
  const b = ownerBase();
  const [[pending], [reported]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(articles).where(eq(articles.status, 'pending')),
    db.select({ n: sql<number>`count(distinct ${commentReports.commentId})::int` }).from(commentReports),
  ]);
  return (
    <div className="adm">
      <aside className="adm-side">
        <Link href={b} className="adm-brand">Lost Docs</Link>
        <div className="adm-brand-sub">Editor dashboard</div>
        <AdminNav base={b} items={[
          { href: b, label: 'Overview' },
          { href: `${b}/queue`, label: 'Review queue', count: pending.n, hot: true },
          { href: `${b}/articles`, label: 'Articles' },
          { href: `${b}/comments`, label: 'Comments', count: reported.n },
          { href: `${b}/logs`, label: 'Activity log' },
        ]} />
        <div className="adm-side-foot">
          <Link className="adm-btn" href={`${b}/articles/new`}>+ New article</Link>
          <Link href="/" className="adm-muted">View site ↗</Link>
          <span>{o.email}</span>
        </div>
      </aside>
      <main className="adm-main">{children}</main>
    </div>
  );
}
