import { asc, eq, sql } from 'drizzle-orm';
import { articles, db, profiles } from '@/db/client';
import { parseReview } from '@/lib/classify';
import { RULES } from '@/lib/guidelines';
import { renderMarkdown } from '@/lib/markdown';
import { requireOwner } from '@/lib/session';
import { getTopic, TOPICS } from '@/lib/topics';
import { approve, reject, requestRewrite, runAiCheck, setTopic } from '../actions';

const ruleTitle = (id: string) => RULES.find((r) => r.id === id)?.title ?? id;

export default async function Queue() {
  await requireOwner();
  const rows = await db.select({ a: articles, author: sql<string | null>`coalesce(${profiles.displayName}, ${profiles.name})`, email: profiles.email }).from(articles)
    .leftJoin(profiles, eq(profiles.userId, articles.authorId)).where(eq(articles.status, 'pending')).orderBy(asc(articles.submittedAt));
  const rendered = await Promise.all(rows.map((r) => renderMarkdown(r.a.bodyMd, { trusted: false, ads: false })));
  return (
    <>
      <h1>Review queue ({rows.length})</h1>
      {rows.length === 0 && <p>Nothing waiting.</p>}
      {rows.map((r, i) => {
        const ai = parseReview(r.a.aiReview);
        const suggested = ai && ai.topic !== r.a.topicSlug ? getTopic(ai.topic) : undefined;
        return (
          <div key={r.a.id} style={{ borderTop: '1px solid var(--rule)', padding: '16px 0' }}>
            <h2 style={{ fontSize: 22 }}>{r.a.title}</h2>
            <p>{r.a.summary} <span className="meta">by {r.author ?? 'unknown'} ({r.email ?? 'no email'}) · {getTopic(r.a.topicSlug)?.name ?? r.a.topicSlug}</span></p>

            <div style={{ border: '1px solid var(--rule)', padding: 12, margin: '8px 0' }}>
              <b>AI check</b> <span className="meta">(advisory only)</span>
              {!ai && <p className="meta">{r.a.aiReviewedAt ? 'Unavailable.' : 'Not run yet.'}</p>}
              {ai && (
                <>
                  <p><b>{ai.verdict === 'ok' ? 'No guideline problems' : 'Flagged'}</b>, suggests <b>{ai.recommendation}</b>. Topic: <b>{getTopic(ai.topic)?.name}</b> ({Math.round(ai.confidence * 100)}%): {ai.topicReason}</p>
                  {ai.violations.length > 0 && (
                    <ul>{ai.violations.map((v, k) => <li key={k}><b>{v.rule} {ruleTitle(v.rule)}:</b> {v.why}{v.quote && <> <q>{v.quote}</q></>}</li>)}</ul>
                  )}
                  {suggested && <form action={setTopic}><input type="hidden" name="id" value={r.a.id} /><input type="hidden" name="topic" value={ai.topic} /><button className="ghost">Move to {suggested.name}</button></form>}
                </>
              )}
              <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
                <form action={runAiCheck}><input type="hidden" name="id" value={r.a.id} /><button className="ghost">{ai ? 'Re-run AI check' : 'Run AI check'}</button></form>
                <form action={setTopic} style={{ display: 'flex', gap: 6 }}>
                  <input type="hidden" name="id" value={r.a.id} />
                  <select name="topic" defaultValue={r.a.topicSlug} aria-label="Topic">{TOPICS.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select>
                  <button className="ghost">Set topic</button>
                </form>
              </div>
            </div>

            <details><summary>Preview (sanitized, as readers will see it)</summary><div className="preview prose" dangerouslySetInnerHTML={{ __html: rendered[i].html }} /></details>
            <div style={{ display: 'flex', gap: 24, marginTop: 12, flexWrap: 'wrap' }}>
              <form action={approve}><input type="hidden" name="id" value={r.a.id} /><button>Approve and publish</button></form>
              <form action={requestRewrite}><input type="hidden" name="id" value={r.a.id} /><input name="note" defaultValue={ai?.authorFeedback ?? ''} placeholder="What to rewrite (shown to author)" maxLength={1000} /><button className="ghost">Request rewrite</button></form>
              <form action={reject}><input type="hidden" name="id" value={r.a.id} /><input name="note" placeholder="Reason (shown to author on their account)" maxLength={1000} /><button className="ghost">Reject</button></form>
            </div>
          </div>
        );
      })}
    </>
  );
}
