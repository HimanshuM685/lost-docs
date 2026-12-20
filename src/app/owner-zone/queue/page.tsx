import Link from 'next/link';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { articles, db, profiles } from '@/db/client';
import { Badge, EmptyState, PageHeader, Pager, SearchBox, wordsOf } from '@/components/admin';
import { ConfirmButton } from '@/components/admin-confirm';
import { PendingNote, SubmitButton } from '@/components/admin-submit';
import { versionSql } from '@/lib/article-version';
import { cleanQ, searchWhere } from '@/lib/admin-filter';
import { parseReview } from '@/lib/classify';
import { RULES } from '@/lib/guidelines';
import { renderMarkdown } from '@/lib/markdown';
import { describeMetrics, articleMetrics } from '@/lib/metrics';
import { lookup } from '@/lib/notes';
import { flat } from '@/lib/params';
import { pageInfo } from '@/lib/paginate';
import { positiveInt } from '@/lib/review';
import { ownerBase, requireOwner } from '@/lib/session';
import { timeAgo } from '@/lib/time';
import { getTopic, TOPICS } from '@/lib/topics';
import { approve, reject, requestRewrite, runAiCheck, setTopic } from '../actions';

export const maxDuration = 60; // the Gemini call can take up to 45 seconds

const PER = 20;
const DONE: Record<string, string> = {
  approve: 'Published.', reject: 'Rejected. The author sees your reason on their account.', rewrite: 'Sent back to the author with your note.',
  ai: 'AI check finished. It is a report only; the decision is yours.',
  changed: 'The author changed this article while you were reviewing it. Read the new version, then decide again. Nothing was published or rejected.',
  stale: 'That article is no longer pending (someone already decided, or it was edited). Nothing was changed.', invalid: 'Invalid request.',
};
const AI: Record<string, string> = {
  nokey: 'GEMINI_API_KEY is not set on the server, so the AI check cannot run.',
  failed: 'The AI service did not respond or returned something unusable. Try again in a moment.',
  limit: 'Daily AI check limit reached.',
};
const ruleTitle = (id: string) => RULES.find((r) => r.id === id)?.title ?? id;
const TECH = { solid: 'Solid tech', thin: 'Thin tech', none: 'No tech' } as const;
const FIT = { good: 'Fits', partial: 'Loose fit', none: 'No fit' } as const;

type SP = Record<'q' | 'topic' | 'sort' | 'id' | 'page' | 'done' | 'ai', string | string[] | undefined>;

export default async function Queue({ searchParams }: { searchParams: Promise<SP> }) {
  await requireOwner();
  const sp = flat(await searchParams);
  const b = ownerBase();
  const q = cleanQ(sp.q);
  const topic = getTopic(sp.topic ?? '')?.slug;
  const newest = sp.sort === 'new';
  const where = and(eq(articles.status, 'pending'), topic ? eq(articles.topicSlug, topic) : undefined, searchWhere(q));

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(articles).where(where);
  const pg = pageInfo(total, sp.page, PER);
  const author = sql<string | null>`coalesce(${profiles.displayName}, ${profiles.name})`;
  const list = await db.select({ id: articles.id, title: articles.title, topic: articles.topicSlug, at: articles.submittedAt, author })
    .from(articles).leftJoin(profiles, eq(profiles.userId, articles.authorId)).where(where)
    .orderBy(newest ? desc(articles.submittedAt) : asc(articles.submittedAt)).limit(PER).offset(pg.offset);

  // Selected article: ?id= if it is still pending, else the first one on this page (stale bookmarks, just-decided ids).
  const pick = (id: number) => db.select({ a: articles, author, email: profiles.email, chosen: profiles.displayName, googleName: profiles.name, v: versionSql }).from(articles).leftJoin(profiles, eq(profiles.userId, articles.authorId))
    .where(and(eq(articles.id, id), eq(articles.status, 'pending')));
  const wantId = positiveInt(sp.id);
  let [sel] = wantId ? await pick(wantId) : [];
  if (!sel && list[0]) [sel] = await pick(list[0].id);
  const html = sel ? (await renderMarkdown(sel.a.bodyMd, { trusted: false, ads: false })).html : '';
  const ai = sel ? parseReview(sel.a.aiReview) : null;
  const facts = sel ? articleMetrics(sel.a.bodyMd) : null;
  const suggested = ai?.category && ai.category !== sel?.a.topicSlug ? getTopic(ai.category) : undefined;

  const params = { q: q || undefined, topic, sort: newest ? 'new' : undefined };
  const href = (extra: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...params, page: sp.page, ...extra })) if (v) u.set(k, v); return `${b}/queue?${u}`; };
  const notice = lookup(DONE, sp.done) ?? lookup(AI, sp.ai);
  const back = new URLSearchParams(Object.entries({ ...params, page: sp.page }).filter(([, v]) => v) as [string, string][]).toString(); // sanitised again by backQuery in the action
  const hidden = sel ? <><input type="hidden" name="id" value={sel.a.id} /><input type="hidden" name="v" value={sel.v} /><input type="hidden" name="back" value={back} /></> : null;

  return (
    <>
      <PageHeader title="Review queue" sub={`${total} waiting${q || topic ? ' (filtered)' : ''}. The AI check is a report only; every decision is yours.`} />
      {notice && <p className={`adm-notice${sp.done === 'stale' || sp.ai ? ' warn' : ''}`} role="status">{notice}</p>}
      <div className="adm-queue">
        <aside className="adm-card adm-qlist" aria-label="Pending articles">
          <div className="adm-qlist-top">
            <SearchBox q={q} keep={{ topic, sort: newest ? 'new' : undefined }} placeholder="Search title or summary" />
            <div className="adm-toolbar" style={{ margin: 0 }}>
              <form style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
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

        <section key={sel ? `${sel.a.id}:${sel.v}:${sel.a.aiReviewedAt?.getTime() ?? 0}` : 'none'} className="adm-card" aria-label="Selected article">
          {!sel ? <EmptyState title="Select an article" text="Pick one from the list to review it." /> : (
            <>
              <div className="adm-detail-h">
                <Badge tone="warn">pending</Badge>
                <h2>{sel.a.title}</h2>
                <p style={{ margin: '0 0 8px' }}>{sel.a.summary}</p>
                <div className="adm-meta">
                  <span>by <b>{sel.author ?? 'unknown'}</b>{sel.chosen && sel.googleName !== sel.chosen ? <span className="adm-aka"> AKA {sel.googleName}</span> : null}{sel.email ? ` (${sel.email})` : ''}</span>
                  <span>{getTopic(sel.a.topicSlug)?.name ?? sel.a.topicSlug}</span>
                  <span>{wordsOf(sel.a.bodyMd).toLocaleString()} words</span>
                  <span>submitted {timeAgo(sel.a.submittedAt)}</span>
                </div>
              </div>
              <div className="adm-detail-body">
                <div className="adm-ai" id="ai-check">
                  <div className="adm-ai-h">
                    <b>AI check <span className="adm-muted">· a report, not a recommendation</span></b>
                    <form action={runAiCheck} className="adm-actions">{hidden}<SubmitButton working="Checking…">{ai ? 'Re-run' : 'Run AI check'}</SubmitButton><PendingNote>Reading the article. This usually takes 10 to 30 seconds.</PendingNote></form>
                  </div>
                  {facts && <div className="adm-chips" aria-label="Measured facts">{describeMetrics(facts).split(', ').map((c) => <span key={c} className="adm-chip">{c}</span>)}</div>}
                  {!ai && <p className="adm-muted">{sel.a.aiReview ? 'The stored result is from an older version. Run it again.' : 'Not run for this article yet.'}</p>}
                  {ai && (
                    <>
                      <p><Badge tone={ai.fit === 'good' ? 'ok' : ai.fit === 'partial' ? 'warn' : 'bad'}>{FIT[ai.fit]}</Badge>{' '}<Badge tone={ai.tech === 'solid' ? 'ok' : ai.tech === 'thin' ? 'warn' : 'bad'}>{TECH[ai.tech]}</Badge>{' '}
                        {ai.category ? <>Closest category: <b>{getTopic(ai.category)?.name}</b>. </> : null}
                        {ai.fit === 'none' && ai.newCategory ? <>Nothing here fits. It reads like <b>{ai.newCategory}</b>. </> : null}
                        {ai.reason}</p>
                      {ai.notes.length > 0 && <ul>{ai.notes.map((v, k) => <li key={k}><b>{ruleTitle(v.rule)}:</b> {v.why}{v.quote && <> <q>{v.quote}</q></>}</li>)}</ul>}
                      {suggested && <form action={setTopic}><input type="hidden" name="id" value={sel.a.id} /><input type="hidden" name="topic" value={suggested.slug} /><SubmitButton>Move to {suggested.name}</SubmitButton></form>}
                    </>
                  )}
                  <form action={setTopic} className="adm-actions">
                    <input type="hidden" name="id" value={sel.a.id} />
                    <select name="topic" defaultValue={sel.a.topicSlug} aria-label="Topic">{TOPICS.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select>
                    <SubmitButton>Set topic</SubmitButton>
                  </form>
                </div>
                <div className="adm-preview prose" dangerouslySetInnerHTML={{ __html: html }} />
              </div>
              <div className="adm-decide">
                <div className="adm-decide-row">
                  <form action={approve} className="one">{hidden}<ConfirmButton message="Publish this article now?" className="adm-btn primary">Approve and publish</ConfirmButton></form>
                  <form action={requestRewrite}>{hidden}<div style={{ flex: 1, minWidth: 0 }}>{ai?.rewriteNote && <p className="adm-note-label">Drafted by AI. Edit before sending.</p>}<input type="text" name="note" defaultValue={ai?.rewriteNote ?? ''} placeholder="What should the author change? (shown to them)" maxLength={1000} aria-label="Change request note" style={{ width: '100%' }} /></div><SubmitButton working="Sending…" confirm="Send this change request to the author?">Request changes</SubmitButton></form>
                  <form action={reject}>{hidden}<div style={{ flex: 1, minWidth: 0 }}>{ai?.rejectNote && <p className="adm-note-label">Drafted by AI. Edit before sending.</p>}<input type="text" name="note" defaultValue={ai?.rejectNote ?? ''} placeholder="Reason for rejecting (shown to author)" maxLength={1000} aria-label="Rejection reason" style={{ width: '100%' }} /></div><ConfirmButton message="Reject this article?">Reject</ConfirmButton></form>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
