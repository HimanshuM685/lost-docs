'use client';
import { useActionState } from 'react';
import { saveOwnerArticle } from '../../actions';

type A = { id: number; slug: string; title: string; summary: string; topicSlug: string; bodyMd: string; status: string; heroUrl: string | null; heroAlt: string };

export function Editor({ a, topics }: { a?: A; topics: { slug: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveOwnerArticle, undefined);
  return (
    <form action={action} style={{ maxWidth: 'none' }}>
      {a && <input type="hidden" name="id" value={a.id} />}
      <label>Title<input name="title" defaultValue={a?.title} required /></label>
      <label>Slug<input name="slug" defaultValue={a?.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" required /></label>
      <label>Summary<input name="summary" defaultValue={a?.summary} required /></label>
      <label>Topic<select name="topic" defaultValue={a?.topicSlug}>{topics.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select></label>
      <label>Hero image (PNG/JPEG/WebP under 3.5 MB, converted to WebP ≤1600px){a?.heroUrl ? ' · current image kept unless you choose a new one' : ''}<input name="hero" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      <label>Hero alt<input name="heroAlt" defaultValue={a?.heroAlt} /></label>
      <label>Body (Markdown, raw HTML allowed for you)<textarea name="body" defaultValue={a?.bodyMd} required /></label>
      <label>Status<select name="status" defaultValue={a?.status === 'published' ? 'published' : 'draft'}><option value="draft">Draft</option><option value="published">Published</option></select></label>
      {state?.error && <p className="err">{state.error}</p>}
      <button disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>
    </form>
  );
}
