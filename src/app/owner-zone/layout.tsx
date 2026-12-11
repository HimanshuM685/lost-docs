import Link from 'next/link';
import { ownerBase, requireOwner } from '@/lib/session';

export const metadata = { title: 'Editor', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  await requireOwner();
  const b = ownerBase();
  return (
    <div className="admin">
      <nav>
        <span className="sp">Lost Docs editor</span>
        <Link href={`${b}/queue`}>Queue</Link><Link href={`${b}/articles`}>Articles</Link>
        <Link href={`${b}/comments`}>Comments</Link><Link href={`${b}/logs`}>Logs</Link>
      </nav>
      {children}
    </div>
  );
}
