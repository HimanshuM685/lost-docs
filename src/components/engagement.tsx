'use client';
import Link from 'next/link';
import { useEffect, useState, useTransition } from 'react';
import { addComment, loadEngagement, react, toggleBookmark, type Engagement } from '@/app/actions/engagement';

export function EngagementPanel({ articleId }: { articleId: number }) {
  const [e, setE] = useState<Engagement | null>(null);
  const [text, setText] = useState('');
  const [pending, start] = useTransition();
  useEffect(() => { loadEngagement(articleId).then(setE); }, [articleId]);
  if (!e) return <section className="engage"><p className="meta">Loading…</p></section>;

  const run = (f: () => Promise<Engagement>) => start(async () => setE(await f()));
  return (
    <section className="engage">
      <div className="actions">
        <button disabled={pending} className={e.mine === 1 ? 'on' : ''} onClick={() => run(() => react(articleId, 1))}>▲ Like {e.likes}</button>
        <button disabled={pending} className={e.mine === -1 ? 'on' : ''} onClick={() => run(() => react(articleId, -1))}>▼ Dislike {e.dislikes}</button>
        <button disabled={pending} className={e.bookmarked ? 'on' : ''} onClick={() => run(() => toggleBookmark(articleId))}>{e.bookmarked ? '★ Saved' : '☆ Save'}</button>
      </div>
      {!e.signedIn && <p className="meta"><Link href="/login">Sign in</Link> to react, save and comment.</p>}
      {e.error && <p className="err">{e.error}</p>}
      <h2>Comments ({e.comments.length})</h2>
      <ul className="comments">
        {e.comments.map((c) => (
          <li key={c.id}><b>{c.name}</b> <span className="meta">{new Date(c.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span><p>{c.body}</p></li>
        ))}
      </ul>
      {e.signedIn && (
        <form onSubmit={(ev) => { ev.preventDefault(); const t = text; setText(''); run(() => addComment(articleId, t)); }}>
          <textarea value={text} onChange={(ev) => setText(ev.target.value)} maxLength={2000} rows={4} placeholder="Add a comment (plain text)" required />
          <button disabled={pending}>Post comment</button>
        </form>
      )}
    </section>
  );
}
