'use client';
import { useActionState } from 'react';
import { saveSubmission } from '@/app/actions/submissions';

type A = { id: number; title: string; summary: string; topicSlug: string; bodyMd: string; heroAlt: string };

export function SubmissionForm({ a, topics }: { a?: A; topics: { slug: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveSubmission, undefined);
  return (
    <form className="form" action={action}>
      {a && <input type="hidden" name="id" value={a.id} />}
      <label>Title<input name="title" defaultValue={a?.title} maxLength={140} required /></label>
      <label>One-line summary<input name="summary" defaultValue={a?.summary} maxLength={240} required /></label>
      <label>Topic<select name="topic" defaultValue={a?.topicSlug}>{topics.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select></label>
      <label>Hero image (optional; PNG, JPEG or WebP under 3.5 MB, converted to a small WebP)<input name="hero" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      <label>Hero alt text<input name="heroAlt" defaultValue={a?.heroAlt} maxLength={200} /></label>
      <label>Body (Markdown; HTML is removed)<textarea name="body" defaultValue={a?.bodyMd} maxLength={60000} required /></label>
      {state?.error && <p className="err">{state.error}</p>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn" name="intent" value="draft" disabled={pending}>Save draft</button>
        <button className="btn primary" name="intent" value="submit" disabled={pending}>Submit for review</button>
      </div>
    </form>
  );
}
