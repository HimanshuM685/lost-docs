import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { logout } from './actions';

export const metadata = { title: 'Admin', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <div className="admin">
      <nav>
        <span className="sp">Lost Docs admin</span>
        {user && <><Link href="/admin/articles">Articles</Link><Link href="/admin/logs">Logs</Link>
          <form action={logout}><button className="ghost">Log out</button></form></>}
      </nav>
      {children}
    </div>
  );
}
