'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { addComment, deleteOwnComment, react, reportComment, toggleBookmark } from '@/app/actions/engagement';
import { withMe, type Engagement, type Reply, type Thread } from '@/lib/engagement-types';
import { initialOf } from '@/lib/profile';
import { timeAgo } from '@/lib/time';
import { REASON_LABEL, REPORT_REASONS } from '@/lib/thread';

function Avatar({ name, image }: { name: string; image: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  return image ? <img className="avatar sm" src={image} alt="" width={32} height={32} referrerPolicy="no-referrer" loading="lazy" /> : <span className="avatar sm" aria-hidden="true">{initialOf(name)}</span>;
}

type Mode = { kind: 'reply' | 'report' | 'delete'; id: number } | null;

function Item({ c, signedIn, root, mode, setMode, run, articleId, pending }: {
  c: Reply; signedIn: boolean; root: Thread; mode: Mode; setMode: (m: Mode) => void; run: (f: () => Promise<Engagement>) => void; articleId: number; pending: boolean;
}) {
  const [text, setText] = useState('');
  const here = (k: NonNullable<Mode>['kind']) => mode?.kind === k && mode.id === c.id;
  return (
    <li className="comment">
      <Avatar name={c.name} image={c.image} />
      <div>
        <div className="c-head">
          <Link className="c-name" href={`/u/${c.userId}`}><b>{c.name}</b></Link>
          {c.badge && <span className={`badge ${c.badge}`}>{c.badge === 'owner' ? 'Owner' : 'Author'}</span>}
          <time className="meta" dateTime={c.at}>{timeAgo(new Date(c.at))}</time>
        </div>
        <p>{c.body}</p>
        {signedIn && (
          <div className="c-actions">
            <button type="button" onClick={() => setMode(here('reply') ? null : { kind: 'reply', id: c.id })}>Reply</button>
            {c.mine
              ? <button type="button" onClick={() => setMode(here('delete') ? null : { kind: 'delete', id: c.id })}>Delete</button>
              : c.reported ? <span className="meta">Reported</span>
              : <button type="button" onClick={() => setMode(here('report') ? null : { kind: 'report', id: c.id })}>Report</button>}
          </div>
        )}
        {here('delete') && (
          <div className="c-inline" role="group" aria-label="Confirm delete">
            <span>Delete this comment{root.id === c.id && root.replies.length ? ' and its replies' : ''}?</span>
            <button type="button" disabled={pending} onClick={() => { setMode(null); run(() => deleteOwnComment(articleId, c.id)); }}>Yes, delete</button>
            <button type="button" onClick={() => setMode(null)}>Cancel</button>
          </div>
        )}
        {here('report') && (
          <div className="c-inline" role="group" aria-label="Report reason">
            <span>Report as:</span>
            {REPORT_REASONS.map((r) => <button key={r} type="button" disabled={pending} onClick={() => { setMode(null); run(() => reportComment(articleId, c.id, r)); }}>{REASON_LABEL[r]}</button>)}
            <button type="button" onClick={() => setMode(null)}>Cancel</button>
          </div>
        )}
        {here('reply') && (
          <form className="c-reply" onSubmit={(ev) => { ev.preventDefault(); const t = text; setText(''); setMode(null); run(() => addComment(articleId, t, c.id)); }}>
            <label className="sr" htmlFor={`r-${c.id}`}>Reply to {c.name}</label>
            <textarea id={`r-${c.id}`} value={text} onChange={(ev) => setText(ev.target.value)} maxLength={2000} rows={3} placeholder={`Reply to ${c.name}`} required autoFocus />
            <button disabled={pending}>Post reply</button>
          </form>
        )}
      </div>
    </li>
  );
}

export function EngagementPanel({ articleId }: { articleId: number }) {
  const ref = useRef<HTMLElement>(null);
  const [e, setE] = useState<Engagement | null>(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [text, setText] = useState('');
  const [mode, setMode] = useState<Mode>(null);
  const [pending, start] = useTransition();

  // Load only once the panel is close to the screen, so unread articles cost nothing.
  useEffect(() => {
    const el = ref.current;
    if (near || !el) return;
    if (!('IntersectionObserver' in window)) { setNear(true); return; }
    const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  // Two plain GETs in parallel. A timeout or error ends in a Retry button, never an endless spinner.
  useEffect(() => {
    if (!near) return;
    const ctl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; ctl.abort(); }, 8000);
    const get = async (u: string) => { const r = await fetch(u, { signal: ctl.signal }); if (!r.ok) throw new Error(`${r.status}`); return r.json(); };
    setFailed(false);
    Promise.all([get(`/api/articles/${articleId}/comments`), get(`/api/articles/${articleId}/me`)])
      .then(([p, m]) => setE(withMe(p, m)))
      .catch(() => { if (!ctl.signal.aborted || timedOut) setFailed(true); })
      .finally(() => clearTimeout(timer));
    return () => { ctl.abort(); clearTimeout(timer); };
  }, [articleId, near, tries]);

  if (!e) {
    return (
      <section ref={ref} className="engage" aria-label="Reactions and comments" aria-busy={!failed}>
        {failed
          ? <p className="meta">Comments could not load. <button type="button" onClick={() => setTries((n) => n + 1)}>Retry</button></p>
          : <p className="meta">Loading…</p>}
      </section>
    );
  }

  const run = (f: () => Promise<Engagement>) => start(async () => {
    try { setE(await f()); } catch { setE((cur) => (cur ? { ...cur, error: 'Something went wrong. Please try again.' } : cur)); }
  });
  return (
    <section ref={ref} className="engage" aria-label="Reactions and comments">
      <div className="actions">
        <button disabled={pending} aria-pressed={e.mine === 1} className={e.mine === 1 ? 'on' : ''} onClick={() => run(() => react(articleId, 1))}>Like {e.likes}</button>
        <button disabled={pending} aria-pressed={e.mine === -1} className={e.mine === -1 ? 'on' : ''} onClick={() => run(() => react(articleId, -1))}>Dislike {e.dislikes}</button>
        <button disabled={pending} aria-pressed={e.bookmarked} className={e.bookmarked ? 'on' : ''} onClick={() => run(() => toggleBookmark(articleId))}>{e.bookmarked ? 'Saved' : 'Save'}</button>
      </div>
      {!e.signedIn && <p className="meta"><Link href="/login">Sign in with Google</Link> to react, save, comment and report.</p>}
      {e.error && <p className="err" role="alert">{e.error}</p>}
      <h2>{e.total === 1 ? '1 comment' : `${e.total} comments`}</h2>
      {e.signedIn && (
        <form className="c-new" onSubmit={(ev) => { ev.preventDefault(); const t = text; setText(''); run(() => addComment(articleId, t)); }}>
          <label className="sr" htmlFor="new-comment">Add a comment</label>
          <textarea id="new-comment" value={text} onChange={(ev) => setText(ev.target.value)} maxLength={2000} rows={3} placeholder="Add a comment (plain text)" required />
          <button disabled={pending}>Post comment</button>
        </form>
      )}
      {e.comments.length === 0 && <p className="meta">{e.signedIn ? 'No comments yet. Start the conversation.' : 'No comments yet.'}</p>}
      <ul className="comments">
        {e.comments.map((c) => (
          <li key={c.id} className="thread">
            <ul className="comments one">
              <Item c={c} root={c} signedIn={e.signedIn} mode={mode} setMode={setMode} run={run} articleId={articleId} pending={pending} />
            </ul>
            {c.replies.length > 0 && (
              <ul className="comments replies">
                {c.replies.map((r) => <Item key={r.id} c={r} root={c} signedIn={e.signedIn} mode={mode} setMode={setMode} run={run} articleId={articleId} pending={pending} />)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
