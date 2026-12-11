import Link from 'next/link';
import { adminStats } from '@/lib/admin-stats';
import { AdminNav } from '@/components/admin-nav';
import { ownerBase, requireOwner } from '@/lib/session';

export const metadata = { title: 'Editor', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const o = await requireOwner();
  const b = ownerBase();
  const stats = await adminStats();
  return (
    <div className="adm">
      <aside className="adm-side">
        <Link href={b} className="adm-brand">Lost Docs</Link>
        <div className="adm-brand-sub">Editor dashboard</div>
        <AdminNav base={b} items={[
          { href: b, label: 'Overview' },
          { href: `${b}/queue`, label: 'Review queue', count: stats.pending, hot: true },
          { href: `${b}/articles`, label: 'Articles' },
          { href: `${b}/comments`, label: 'Comments', count: stats.reported },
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
