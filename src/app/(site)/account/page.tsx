import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { SignOutButton } from '@/components/auth-link';
import { articles, bookmarks, db } from '@/db/client';
import { NOTES } from '@/lib/notes';
import { ownerStatus } from '@/lib/roles';
import { requireUser } from '@/lib/session';
import { deleteDraft } from '../../actions/submissions';

export const metadata = { title: 'Account', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Account({ searchParams }: { searchParams: Promise<{ note?: string }> }) {
  const u = await requireUser();
  const note = NOTES[(await searchParams).note ?? ''];
  const owner = ownerStatus(u);
  const saved = await db.select({ slug: articles.slug, title: articles.title, status: articles.status })
    .from(bookmarks).innerJoin(articles, eq(articles.id, bookmarks.articleId)).where(eq(bookmarks.userId, u.id)).orderBy(desc(bookmarks.createdAt));
  const mine = await db.select().from(articles).where(eq(articles.authorId, u.id)).orderBy(desc(articles.updatedAt));
  return (
    <>
      <h1 className="page-title">Your account</h1>
      {note && <p className="err">{note}</p>}
      {owner.state === 'owner' && <p><Link className="btn primary" href={owner.path}>Open editor dashboard</Link></p>}
      {owner.state === 'misconfigured' && <p className="err">Owner access: {owner.reason}</p>}
      <p className="meta">{u.name} · {u.email}</p>
      <div className="engage" style={{ border: 0, padding: 0 }}><SignOutButton /> <Link className="btn primary" href="/write">Write an article</Link></div>
      <div className="section-title">Your submissions</div>
      {mine.length === 0 && <p>Nothing yet.</p>}
      {mine.map((a) => (
        <div className="row" key={a.id}>
          <span className="status">{a.status}</span>
          <h3>{a.status === 'published' ? <Link href={`/articles/${a.slug}`}>{a.title}</Link> : a.title}</h3>
          {a.reviewNote && <p><b>Editor note:</b> {a.reviewNote}</p>}
          {['draft', 'rejected'].includes(a.status) && !a.isOwnerPost && (
            <div className="engage" style={{ border: 0, padding: 0, display: 'flex', gap: 8 }}>
              <Link className="btn" href={`/write/${a.id}`}>Edit</Link>
              <form action={deleteDraft}><input type="hidden" name="id" value={a.id} /><button>Delete</button></form>
            </div>
          )}
        </div>
      ))}
      <div className="section-title">Saved articles</div>
      {saved.length === 0 && <p>Nothing saved yet.</p>}
      {saved.map((s) => <div className="row" key={s.slug}><h3>{s.status === 'published' ? <Link href={`/articles/${s.slug}`}>{s.title}</Link> : s.title}</h3></div>)}
    </>
  );
}
