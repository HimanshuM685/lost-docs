'use client';
import { useActionState } from 'react';
import { saveArticle } from '../../actions';

type A = { id: number; slug: string; title: string; summary: string; topicSlug: string; bodyMd: string; status: string; heroUrl: string | null; heroAlt: string };

export function Editor({ a, topics }: { a?: A; topics: { slug: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveArticle, undefined);
  return (
    <form action={action} style={{ maxWidth: 'none' }}>
      {a && <input type="hidden" name="id" value={a.id} />}
      <label>Title<input name="title" defaultValue={a?.title} required /></label>
      <label>Slug (lowercase-with-dashes)<input name="slug" defaultValue={a?.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" required /></label>
      <label>Summary (one line)<input name="summary" defaultValue={a?.summary} required /></label>
      <label>Topic<select name="topic" defaultValue={a?.topicSlug}>{topics.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select></label>
      <label>Hero image<input name="hero" type="file" accept="image/*" /></label>
      <input type="hidden" name="heroUrl" value={a?.heroUrl ?? ''} />
      <label>Hero alt text<input name="heroAlt" defaultValue={a?.heroAlt} /></label>
      <label>Body (Markdown; use &lt;div class="callout"&gt; for "what went wrong")<textarea name="body" defaultValue={a?.bodyMd} /></label>
      <label>Status<select name="status" defaultValue={a?.status ?? 'draft'}><option value="draft">Draft</option><option value="published">Published</option></select></label>
      {state?.error && <p className="err">{state.error}</p>}
      <button disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>
    </form>
  );
}
