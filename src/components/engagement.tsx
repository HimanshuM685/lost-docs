'use client';
import { AnimatePresence, type HTMLMotionProps } from 'motion/react';
import * as m from 'motion/react-m';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { addComment, deleteOwnComment, react, reportComment, toggleBookmark } from '@/app/actions/engagement';
import { flipBookmark, flipReaction, myCommentIds, withMe, type Engagement, type Reply, type Thread } from '@/lib/engagement-types';
import { initialOf } from '@/lib/profile';
import { Spinner } from './spinner';
import { timeAgo } from '@/lib/time';
import { REASON_LABEL, REPORT_REASONS } from '@/lib/thread';

function Avatar({ name, image }: { name: string; image: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  return image ? <img className="avatar sm" src={image} alt="" width={32} height={32} referrerPolicy="no-referrer" loading="lazy" /> : <span className="avatar sm" aria-hidden="true">{initialOf(name)}</span>;
}

/** Same shape as the real panel, so nothing jumps when the data arrives. */
function EngageSkeleton() {
  const row = (reply = false) => (
    <li className={`sk-row${reply ? ' sk-reply' : ''}`}>
      <span className="sk sk-av" />
      <div><span className="sk sk-line sk-w30" /><span className="sk sk-line" /><span className="sk sk-line sk-w70" /></div>
    </li>
  );
  return (
    <>
      <p className="sr" role="status">Loading comments</p>
      <div aria-hidden="true">
        <div className="actions"><span className="sk sk-btn" /><span className="sk sk-btn" /><span className="sk sk-btn" /></div>
        <span className="sk sk-h2" />
        <span className="sk sk-box" />
        <ul className="comments sk-list">{row()}{row(true)}{row()}</ul>
      </div>
    </>
  );
}

/** Spinner and working label while its own action runs; clicks are ignored while any action runs. aria-disabled (not disabled) keeps keyboard focus on the button. */
function Btn({ k, busy, working, children, onClick, ...p }: { k: string; busy: string | null; working?: string; children: React.ReactNode } & Omit<HTMLMotionProps<'button'>, 'disabled' | 'children'>) {
  const mine = busy === k;
  return <m.button whileTap={{ scale: 0.95 }} {...p} aria-disabled={!!busy || undefined} aria-busy={mine} onClick={(ev) => { if (busy) ev.preventDefault(); else onClick?.(ev); }}>{mine && <Spinner />}{mine && working ? working : children}</m.button>;
}

/** Errors from these actions show next to the control the reader used, not at the top of the panel. */
const inlineKey = (k: string | null) => !!k && /^(delete|report|reply):/.test(k);

type Mode = { kind: 'reply' | 'report' | 'delete'; id: number } | null;
type Run = (key: string, f: () => Promise<Engagement>, done?: string, opt?: Engagement) => Promise<boolean>;

function Item({ c, signedIn, root, mode, setMode, run, articleId, busy, fresh, seen, err }: {
  c: Reply; signedIn: boolean; root: Thread; mode: Mode; setMode: (m: Mode) => void; run: Run; articleId: number; busy: string | null; fresh: boolean; seen: () => void; err: string | null;
}) {
  const [text, setText] = useState('');
  const li = useRef<HTMLLIElement>(null);
  const here = (k: NonNullable<Mode>['kind']) => mode?.kind === k && mode.id === c.id;
  const deleting = busy === `delete:${c.id}`;
  useEffect(() => { if (fresh) li.current?.scrollIntoView({ block: 'nearest' }); }, [fresh]);
  return (
    <m.li ref={li} className={`comment${fresh ? ' fresh' : ''}`} onAnimationEnd={fresh ? seen : undefined}
      initial={{ opacity: 0.6 }} animate={{ opacity: deleting ? 0.5 : 1 }} exit={{ opacity: 0 }}>
      <Avatar name={c.name} image={c.image} />
      <div>
        <div className="c-head">
          {c.username ? <Link className="c-name" href={`/u/${c.username}`}><b>{c.name}</b></Link> : <b>{c.name}</b>}
          {c.badge && <span className={`badge ${c.badge}`}>{c.badge === 'owner' ? 'Owner' : 'Author'}</span>}
          <time className="meta" dateTime={c.at}>{timeAgo(new Date(c.at))}</time>
          {deleting && <span className="meta">Deleting…</span>}
        </div>
        <p>{c.body}</p>
        {signedIn && (
          <div className="c-actions">
            <button type="button" disabled={!!busy} onClick={() => setMode(here('reply') ? null : { kind: 'reply', id: c.id })}>Reply</button>
            {c.mine
              ? <button type="button" disabled={!!busy} onClick={() => setMode(here('delete') ? null : { kind: 'delete', id: c.id })}>Delete</button>
              : c.reported ? <span className="meta">Reported</span>
              : <button type="button" disabled={!!busy} onClick={() => setMode(here('report') ? null : { kind: 'report', id: c.id })}>Report</button>}
          </div>
        )}
        {here('delete') && (
          <div className="c-inline" role="group" aria-label="Confirm delete">
            <span>Delete this comment{root.id === c.id && root.replies.length ? ' and its replies' : ''}?</span>
            <Btn k={`delete:${c.id}`} busy={busy} working="Deleting…" type="button" onClick={async () => { if (await run(`delete:${c.id}`, () => deleteOwnComment(articleId, c.id), 'Comment deleted')) setMode(null); }}>Yes, delete</Btn>
            <button type="button" disabled={!!busy} onClick={() => setMode(null)}>Cancel</button>
          </div>
        )}
        {here('report') && (
          <div className="c-inline" role="group" aria-label="Report reason">
            <span>Report as:</span>
            {REPORT_REASONS.map((r) => (
              <Btn key={r} k={`report:${c.id}:${r}`} busy={busy} working="Reporting…" type="button"
                onClick={async () => { if (await run(`report:${c.id}:${r}`, () => reportComment(articleId, c.id, r), 'Reported. Thanks, the owner will review it.')) setMode(null); }}>{REASON_LABEL[r]}</Btn>
            ))}
            <button type="button" disabled={!!busy} onClick={() => setMode(null)}>Cancel</button>
          </div>
        )}
        {here('reply') && (
          <form className="c-reply" onSubmit={async (ev) => {
            ev.preventDefault();
            if (await run(`reply:${c.id}`, () => addComment(articleId, text, c.id), 'Reply posted')) { setText(''); setMode(null); }
          }}>
            <label className="sr" htmlFor={`r-${c.id}`}>Reply to {c.name}</label>
            <textarea id={`r-${c.id}`} value={text} onChange={(ev) => setText(ev.target.value)} maxLength={2000} rows={3} placeholder={`Reply to ${c.name}`} required autoFocus readOnly={busy === `reply:${c.id}`} />
            <Btn k={`reply:${c.id}`} busy={busy} working="Posting reply…">Post reply</Btn>
          </form>
        )}
        {err && <p className="err" role="alert">{err}</p>}
      </div>
    </m.li>
  );
}

export function EngagementPanel({ articleId }: { articleId: number }) {
  const ref = useRef<HTMLElement>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [e, setE] = useState<Engagement | null>(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [text, setText] = useState('');
  const [mode, setMode] = useState<Mode>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [fresh, setFresh] = useState<number | null>(null);
  const [errKey, setErrKey] = useState<string | null>(null);
  const [posting, setPosting] = useState<{ text: string } | null>(null);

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

  useEffect(() => () => clearTimeout(noteTimer.current), []);

  if (!e) {
    return (
      <section ref={ref} className="engage" aria-label="Reactions and comments" aria-busy={!failed}>
        {failed
          ? <p className="meta">Comments could not load. <button type="button" onClick={() => { setFailed(false); setTries((n) => n + 1); }}>Retry</button></p>
          : <EngageSkeleton />}
      </section>
    );
  }

  const flash = (msg: string) => { setNote(msg); clearTimeout(noteTimer.current); noteTimer.current = setTimeout(() => setNote(''), 3000); };
  /** Runs one action. `opt` shows the result at once; the server reply always replaces it. Resolves true on success. */
  const run: Run = async (key, f, done, opt) => {
    const prev = e;
    setBusy(key); setNote(''); setErrKey(null);
    if (opt) setE(opt);
    try {
      const n = await f();
      setE(n);
      if (n.error) { setErrKey(key); return false; }
      if (key === 'post' || key.startsWith('reply:')) {
        // Highlight the reader's own new comment, not one someone else added since the page loaded.
        const had = myCommentIds(prev);
        const added = [...myCommentIds(n)].find((id) => !had.has(id));
        if (added != null) setFresh(added);
      }
      if (done) flash(done);
      return true;
    } catch {
      setE({ ...prev, error: 'Something went wrong. Please try again.' });
      setErrKey(key);
      return false;
    } finally { setBusy(null); setPosting(null); }
  };
  const signed = e.signedIn;
  const errFor = (id: number) => (e.error && errKey && (errKey === `delete:${id}` || errKey === `reply:${id}` || errKey.startsWith(`report:${id}:`)) ? e.error : null);
  const pendingRow = (
    <li className="comment c-pending" aria-live="polite">
      <span className="avatar sm" aria-hidden="true">…</span>
      <div><div className="c-head"><b>You</b><span className="meta">Posting…</span></div><p>{posting?.text}</p></div>
    </li>
  );

  return (
    <section ref={ref} className="engage" aria-label="Reactions and comments">
      <div className="actions">
        <Btn k="like" busy={busy} aria-pressed={e.mine === 1} className={e.mine === 1 ? 'on' : ''} onClick={() => run('like', () => react(articleId, 1), undefined, signed ? flipReaction(e, 1) : undefined)}>Like {e.likes}</Btn>
        <Btn k="dislike" busy={busy} aria-pressed={e.mine === -1} className={e.mine === -1 ? 'on' : ''} onClick={() => run('dislike', () => react(articleId, -1), undefined, signed ? flipReaction(e, -1) : undefined)}>Dislike {e.dislikes}</Btn>
        <Btn k="save" busy={busy} aria-pressed={e.bookmarked} className={e.bookmarked ? 'on' : ''} onClick={() => run('save', () => toggleBookmark(articleId), signed ? (e.bookmarked ? 'Removed from saved' : 'Saved to your profile') : undefined, signed ? flipBookmark(e) : undefined)}>{e.bookmarked ? 'Saved' : 'Save'}</Btn>
      </div>
      {!e.signedIn && <p className="meta"><Link href="/login">Sign in with Google</Link> to react, save, comment and report.</p>}
      {e.error && !inlineKey(errKey) && <p className="err" role="alert">{e.error}</p>}
      <p className="c-note" role="status">{note}</p>
      <h2>{e.total === 1 ? '1 comment' : `${e.total} comments`}</h2>
      {e.signedIn && (
        <form className="c-new" onSubmit={async (ev) => {
          ev.preventDefault();
          const t = text;
          setPosting({ text: t });
          if (await run('post', () => addComment(articleId, t), 'Comment posted')) setText('');
        }}>
          <label className="sr" htmlFor="new-comment">Add a comment</label>
          <textarea id="new-comment" value={text} onChange={(ev) => setText(ev.target.value)} maxLength={2000} rows={3} placeholder="Add a comment (plain text)" required readOnly={busy === 'post'} />
          <Btn k="post" busy={busy} working="Posting…">Post comment</Btn>
        </form>
      )}
      {e.comments.length === 0 && !posting && <p className="meta">{e.signedIn ? 'No comments yet. Start the conversation.' : 'No comments yet.'}</p>}
      <ul className="comments">
        <AnimatePresence initial={false}>{e.comments.map((c) => (
          <m.li key={c.id} className="thread" exit={{ opacity: 0 }}>
            <ul className="comments one">
              <Item c={c} root={c} signedIn={e.signedIn} mode={mode} setMode={setMode} run={run} articleId={articleId} busy={busy} fresh={fresh === c.id} seen={() => setFresh(null)} err={errFor(c.id)} />
            </ul>
            {c.replies.length > 0 && (
              <ul className="comments replies">
                <AnimatePresence initial={false}>{c.replies.map((r) => <Item key={r.id} c={r} root={c} signedIn={e.signedIn} mode={mode} setMode={setMode} run={run} articleId={articleId} busy={busy} fresh={fresh === r.id} seen={() => setFresh(null)} err={errFor(r.id)} />)}</AnimatePresence>
              </ul>
            )}
          </m.li>
        ))}</AnimatePresence>
        {posting && <li className="thread"><ul className="comments one">{pendingRow}</ul></li>}
      </ul>
    </section>
  );
}
