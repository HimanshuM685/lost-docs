import Link from 'next/link';
import { and, asc, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { articles, db, profiles } from '@/db/client';
import { Badge, EmptyState, PageHeader, Pager, SearchBox, wordsOf } from '@/components/admin';
import { ConfirmButton } from '@/components/admin-confirm';
import { parseReview } from '@/lib/classify';
import { RULES } from '@/lib/guidelines';
import { renderMarkdown } from '@/lib/markdown';
import { pageInfo } from '@/lib/paginate';
import { positiveInt } from '@/lib/review';
import { ownerBase, requireOwner } from '@/lib/session';
import { timeAgo } from '@/lib/time';
import { getTopic, TOPICS } from '@/lib/topics';
import { approve, reject, requestRewrite, runAiCheck, setTopic } from '../actions';

const PER = 20;
const DONE: Record<string, string> = {
  approve: 'Published.', reject: 'Rejected. The author sees your reason on their account.', rewrite: 'Sent back to the author with your note.',
  stale: 'That article is no longer pending (someone already decided, or it was edited). Nothing was changed.', invalid: 'Invalid request.',
};
const AI: Record<string, string> = { failed: 'The AI check did not return a usable result. Is GEMINI_API_KEY set? Try again.', limit: 'Daily AI check limit reached.' };
const ruleTitle = (id: string) => RULES.find((r) => r.id === id)?.title ?? id;
const FIT = { good: 'Fits', partial: 'Loose fit', none: 'No fit' } as const;

type SP = { q?: string; topic?: string; sort?: string; id?: string; page?: string; done?: string; ai?: string };

export default async function Queue({ searchParams }: { searchParams: Promise<SP> }) {
  await requireOwner();
  const sp = await searchParams;
  const b = ownerBase();
  const q = (sp.q ?? '').trim().slice(0, 100);
  const topic = getTopic(sp.topic ?? '')?.slug;
  const newest = sp.sort === 'new';
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
  const where = and(eq(articles.status, 'pending'), topic ? eq(articles.topicSlug, topic) : undefined, q ? or(ilike(articles.title, like), ilike(articles.summary, like)) : undefined);

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(articles).where(where);
  const pg = pageInfo(total, sp.page, PER);
  const author = sql<string | null>`coalesce(${profiles.displayName}, ${profiles.name})`;
  const list = await db.select({ id: articles.id, title: articles.title, topic: articles.topicSlug, at: articles.submittedAt, author })
    .from(articles).leftJoin(profiles, eq(profiles.userId, articles.authorId)).where(where)
    .orderBy(newest ? desc(articles.submittedAt) : asc(articles.submittedAt)).limit(PER).offset(pg.offset);

  // Selected article: ?id= if it is still pending, else the first on this page.
  const wantId = positiveInt(sp.id) ?? list[0]?.id;
  const [sel] = wantId
    ? await db.select({ a: articles, author, email: profiles.email }).from(articles).leftJoin(profiles, eq(profiles.userId, articles.authorId))
        .where(and(eq(articles.id, wantId), eq(articles.status, 'pending')))
    : [];
  const html = sel ? (await renderMarkdown(sel.a.bodyMd, { trusted: false, ads: false })).html : '';
  const ai = sel ? parseReview(sel.a.aiReview) : null;
  const suggested = ai?.category && ai.category !== sel?.a.topicSlug ? getTopic(ai.category) : undefined;

  const params = { q: q || undefined, topic, sort: newest ? 'new' : undefined };
  const href = (extra: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...params, page: sp.page, ...extra })) if (v) u.set(k, v); return `${b}/queue?${u}`; };
  const notice = DONE[sp.done ?? ''] ?? AI[sp.ai ?? ''];

  return (
    <>
      <PageHeader title="Review queue" sub={`${total} waiting${q || topic ? ' (filtered)' : ''}. The AI check is a report only; every decision is yours.`} />
      {notice && <p className={`adm-notice${sp.done === 'stale' || sp.ai ? ' warn' : ''}`} role="status">{notice}</p>}
      <div className="adm-queue">
        <aside className="adm-card adm-qlist" aria-label="Pending articles">
          <div className="adm-qlist-top">
            <SearchBox q={q} keep={{ topic, sort: newest ? 'new' : undefined }} placeholder="Search title or summary" />
            <div className="adm-toolbar" style={{ margin: 0 }}>
              <form style={{ display: 'flex', gap: 6 }}>
                {q && <input type="hidden" name="q" value={q} />}
                <select name="topic" defaultValue={topic ?? ''} aria-label="Topic"><option value="">All topics</option>{TOPICS.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select>
                <select name="sort" defaultValue={newest ? 'new' : ''} aria-label="Sort"><option value="">Oldest first</option><option value="new">Newest first</option></select>
                <button className="adm-btn">Apply</button>
              </form>
            </div>
          </div>
          <div className="adm-qitems">
            {list.length === 0 && <EmptyState title={total === 0 && !q && !topic ? 'Queue is clear' : 'No matches'} text={q || topic ? 'Try clearing the filters.' : 'Nothing is waiting for review.'} />}
            {list.map((a) => (
              <Link key={a.id} className="adm-qitem" href={href({ id: String(a.id), done: undefined })} aria-current={sel?.a.id === a.id ? 'true' : undefined}>
                <b>{a.title}</b>
                <span>{a.author ?? 'unknown'} · {getTopic(a.topic)?.name ?? a.topic} · {timeAgo(a.at)}</span>
              </Link>
            ))}
          </div>
          <div style={{ padding: '0 12px' }}><Pager total={total} raw={sp.page} perPage={PER} base={`${b}/queue`} params={{ ...params, id: sel ? String(sel.a.id) : undefined }} /></div>
        </aside>

        <section className="adm-card" aria-label="Selected article">
          {!sel ? <EmptyState title="Select an article" text="Pick one from the list to review it." /> : (
            <>
              <div className="adm-detail-h">
                <Badge tone="warn">pending</Badge>
                <h2>{sel.a.title}</h2>
                <p style={{ margin: '0 0 8px' }}>{sel.a.summary}</p>
                <div className="adm-meta">
                  <span>by <b>{sel.author ?? 'unknown'}</b>{sel.email ? ` (${sel.email})` : ''}</span>
                  <span>{getTopic(sel.a.topicSlug)?.name ?? sel.a.topicSlug}</span>
                  <span>{wordsOf(sel.a.bodyMd).toLocaleString()} words</span>
                  <span>submitted {timeAgo(sel.a.submittedAt)}</span>
                </div>
              </div>
              <div className="adm-detail-body">
                <div className="adm-ai">
                  <div className="adm-ai-h">
                    <b>AI check <span className="adm-muted">· a report, not a recommendation</span></b>
                    <form action={runAiCheck}><input type="hidden" name="id" value={sel.a.id} /><button className="adm-btn">{ai ? 'Re-run' : 'Run AI check'}</button></form>
                  </div>
                  {!ai && <p className="adm-muted">{sel.a.aiReview ? 'The stored result is from an older version. Run it again.' : 'Not run for this article yet.'}</p>}
                  {ai && (
                    <>
                      <p><Badge tone={ai.fit === 'good' ? 'ok' : ai.fit === 'partial' ? 'warn' : 'bad'}>{FIT[ai.fit]}</Badge>{' '}
                        {ai.category ? <>Closest category: <b>{getTopic(ai.category)?.name}</b>. </> : null}
                        {ai.fit === 'none' && ai.newCategory ? <>Nothing here fits. It reads like <b>{ai.newCategory}</b>. </> : null}
                        {ai.reason}</p>
                      {ai.notes.length > 0 && <ul>{ai.notes.map((v, k) => <li key={k}><b>{ruleTitle(v.rule)}:</b> {v.why}{v.quote && <> <q>{v.quote}</q></>}</li>)}</ul>}
                      {suggested && <form action={setTopic}><input type="hidden" name="id" value={sel.a.id} /><input type="hidden" name="topic" value={suggested.slug} /><button className="adm-btn">Move to {suggested.name}</button></form>}
                    </>
                  )}
                  <form action={setTopic} className="adm-actions">
                    <input type="hidden" name="id" value={sel.a.id} />
                    <select name="topic" defaultValue={sel.a.topicSlug} aria-label="Topic">{TOPICS.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select>
                    <button className="adm-btn">Set topic</button>
                  </form>
                </div>
                <div className="adm-preview prose" dangerouslySetInnerHTML={{ __html: html }} />
              </div>
              <div className="adm-decide">
                <div className="adm-decide-row">
                  <form action={approve} className="one"><input type="hidden" name="id" value={sel.a.id} /><ConfirmButton message="Publish this article now?" className="adm-btn primary">Approve and publish</ConfirmButton></form>
                  <form action={requestRewrite}><input type="hidden" name="id" value={sel.a.id} /><input type="text" name="note" defaultValue={ai?.draftFeedback ?? ''} placeholder="What should the author change? (shown to them)" maxLength={1000} aria-label="Change request note" /><button className="adm-btn">Request changes</button></form>
                  <form action={reject}><input type="hidden" name="id" value={sel.a.id} /><input type="text" name="note" placeholder="Reason for rejecting (shown to author)" maxLength={1000} aria-label="Rejection reason" /><ConfirmButton message="Reject this article?">Reject</ConfirmButton></form>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
