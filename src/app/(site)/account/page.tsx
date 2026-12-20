import Link from 'next/link';
import { and, count, desc, eq, sql } from 'drizzle-orm';
import { SignOutButton } from '@/components/auth-link';
import { articles, bookmarks, comments, db, profiles, reactions } from '@/db/client';
import { lookup, NOTES } from '@/lib/notes';
import { fmtUnlock, initialOf, nextNameChange } from '@/lib/profile';
import { ownerStatus } from '@/lib/roles';
import { SITE } from '@/lib/site';
import { requireUser } from '@/lib/session';
import { timeAgo } from '@/lib/time';
import { deleteMyComment } from '../../actions/profile';
import { SubmitButton } from '@/components/admin-submit';
import { deleteDraft } from '../../actions/submissions';
import { DeleteAccountForm } from './delete-account-form';
import { UsernameForm } from '@/components/username-form';
import { NameForm } from './name-form';

export const metadata = { title: 'Profile', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Account({ searchParams }: { searchParams: Promise<{ note?: string }> }) {
  const u = await requireUser();
  const note = lookup(NOTES, (await searchParams).note);
  const owner = ownerStatus(u);
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, u.id));
  const name = profile?.displayName ?? u.name;
  const googleName = profile?.name ?? u.name;
  const nx = nextNameChange(profile?.nameChangedAt);
  const ux = nextNameChange(profile?.usernameChangedAt);
  const [saved, mine, myComments, [likes], [published]] = await Promise.all([
    db.select({ slug: articles.slug, title: articles.title, status: articles.status }).from(bookmarks)
      .innerJoin(articles, eq(articles.id, bookmarks.articleId)).where(eq(bookmarks.userId, u.id)).orderBy(desc(bookmarks.createdAt)).limit(100),
    db.select({ id: articles.id, slug: articles.slug, title: articles.title, status: articles.status, reviewNote: articles.reviewNote, isOwnerPost: articles.isOwnerPost })
      .from(articles).where(eq(articles.authorId, u.id)).orderBy(desc(articles.updatedAt)).limit(100),
    db.select({ id: comments.id, body: comments.body, at: comments.createdAt, status: comments.status, slug: articles.slug, title: articles.title })
      .from(comments).innerJoin(articles, eq(articles.id, comments.articleId)).where(eq(comments.userId, u.id)).orderBy(desc(comments.createdAt)).limit(50),
    db.select({ n: count() }).from(reactions).where(and(eq(reactions.userId, u.id), eq(reactions.value, 1))),
    db.select({ n: sql<number>`count(*)::int` }).from(articles).where(and(eq(articles.authorId, u.id), eq(articles.status, 'published'), eq(articles.isOwnerPost, false))),
  ]);
  const stats = [['Published', published.n], ['Comments', myComments.length], ['Saved', saved.length], ['Likes given', likes.n]] as const;
  return (
    <>
      <header className="profile-head">
        <span className="avatar lg" aria-hidden="true">
          {u.image
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={u.image} alt="" width={72} height={72} referrerPolicy="no-referrer" />
            : initialOf(name)}
        </span>
        <div>
          <h1>{name}</h1>
          {profile?.displayName && profile.displayName !== googleName && <p className="meta">AKA {googleName} (your Google name)</p>}
          {profile?.username && <p className="meta">@{profile.username}</p>}
          <p className="meta">{u.email}</p>
          <div className="profile-actions">
            <Link className="btn primary" href="/write">Write an article</Link>
            {profile?.username && <Link className="btn" href={`/u/${profile.username}`}>View my public page</Link>}
            {owner.state === 'owner' && <Link className="btn" href={owner.path}>Editor dashboard</Link>}
            <SignOutButton />
          </div>
        </div>
      </header>
      {note && <p className="err" role="alert">{note}</p>}
      {owner.state === 'misconfigured' && <p className="err">Owner access: {owner.reason}</p>}

      <nav className="profile-actions" aria-label="Profile sections">
        <a href="#name">Settings</a><a href="#submissions">Submissions</a><a href="#saved">Bookmarks</a><a href="#comments">Comments</a>
      </nav>
      <dl className="stats">{stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

      <section aria-labelledby="name-h" id="name"><div className="masthead-h"><h2 id="name-h">Display name</h2></div><NameForm current={name} google={googleName} custom={!!profile?.displayName} lockedUntil={nx.unlocksAt ? fmtUnlock(nx.unlocksAt) : null} /></section>

      {/* Without a username the popup is open and holds this same form. */}
      {profile?.username && <section aria-labelledby="user-h" id="username-settings"><div className="masthead-h"><h2 id="user-h">Username</h2></div><UsernameForm current={profile.username} lockedUntil={ux.unlocksAt ? fmtUnlock(ux.unlocksAt) : null} /></section>}

      <section aria-labelledby="sub-h" id="submissions"><div className="masthead-h"><h2 id="sub-h">Your submissions</h2></div>
        {mine.length === 0 && <p className="meta">Nothing yet. Articles you write are reviewed before they appear. <Link href="/write-for-us">Read the writing guide</Link>.</p>}
        {mine.map((a) => (
          <div className="row" key={a.id}>
            <span className="status">{a.status}</span>
            <h3>{a.status === 'published' ? <Link href={`/articles/${a.slug}`}>{a.title}</Link> : a.title}</h3>
            {a.reviewNote && <p><b>Editor note:</b> {a.reviewNote}</p>}
            {a.status === 'pending' && <p className="meta">In review. You can still edit or withdraw it until it is approved.</p>}
            {['draft', 'pending', 'rejected'].includes(a.status) && !a.isOwnerPost && (
              <div className="profile-actions">
                <Link className="btn" href={`/write/${a.id}`}>Edit</Link>
                <form action={deleteDraft}><input type="hidden" name="id" value={a.id} /><SubmitButton className="btn" working="Deleting…" confirm="Delete this submission for good? This cannot be undone.">Delete</SubmitButton></form>
              </div>
            )}
          </div>
        ))}
      </section>

      <section aria-labelledby="saved-h" id="saved"><div className="masthead-h"><h2 id="saved-h">Bookmarks</h2></div>
        {saved.length === 0 && <p className="meta">Nothing saved yet. Use Save on any article.</p>}
        {saved.map((s) => <div className="row" key={s.slug}><h3>{s.status === 'published' ? <Link href={`/articles/${s.slug}`}>{s.title}</Link> : s.title}</h3></div>)}
      </section>

      <section aria-labelledby="com-h" id="comments"><div className="masthead-h"><h2 id="com-h">Your comments</h2></div>
        {myComments.length === 0 && <p className="meta">You have not commented yet.</p>}
        {myComments.map((c) => (
          <div className="row" key={c.id}>
            <p className="c-snippet">{c.body.length > 220 ? `${c.body.slice(0, 220)}…` : c.body}</p>
            <p className="meta">On <Link href={`/articles/${c.slug}`}>{c.title}</Link>, {timeAgo(c.at)}{c.status === 'hidden' ? ', hidden by moderators' : ''}</p>
            <form action={deleteMyComment}><input type="hidden" name="id" value={c.id} /><button className="btn">Delete comment</button></form>
          </div>
        ))}
      </section>

      <section aria-labelledby="data-h" id="data"><div className="masthead-h"><h2 id="data-h">Your data</h2></div>
        <p className="meta data-note">Download everything we hold about you. Questions: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
        <form method="post" action="/api/account/export"><button className="btn">Download my data (JSON)</button></form>
      </section>

      {!u.isOwner && (
        <section aria-labelledby="danger-h" id="danger" className="danger-zone">
          <h2 id="danger-h">Danger zone</h2>
          <div className="danger-row">
            <div><b>Delete this account</b><p className="meta">Your profile and comments are hidden at once and deleted for good after 14 days. Sign in within those 14 days to restore everything. Published articles stay, with your name removed.</p></div>
            <DeleteAccountForm email={u.email} />
          </div>
        </section>
      )}
    </>
  );
}
