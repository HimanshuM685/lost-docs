'use client';
import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { previewMarkdown, type FormState } from '@/app/actions/submissions';
import { HEART, LIMITS, PRINCIPLE, RULES } from '@/lib/guidelines';
import { slugify } from '@/lib/slug';
import { SubmitButton } from './admin-submit';

type A = { id: number; title: string; summary: string; topicSlug: string; bodyMd: string; heroAlt: string; heroUrl: string | null; status: string; reviewNote?: string | null; slug?: string };
type Props = {
  a?: A; topics: { slug: string; name: string }[]; author: string;
  mode: 'author' | 'owner'; guest: boolean; guidelines?: boolean; action: (s: FormState, fd: FormData) => Promise<FormState>; backHref: string;
};
type View = 'write' | 'preview' | 'split';

// [before, after, placeholder] wrapped around the selection; line=true prefixes each line instead.
const TOOLS: { label: string; title: string; wrap?: [string, string, string]; line?: string }[] = [
  { label: 'H2', title: 'Heading', line: '## ' },
  { label: 'H3', title: 'Subheading', line: '### ' },
  { label: 'B', title: 'Bold (Ctrl+B)', wrap: ['**', '**', 'bold'] },
  { label: 'I', title: 'Italic (Ctrl+I)', wrap: ['*', '*', 'italic'] },
  { label: 'Link', title: 'Link (Ctrl+K)', wrap: ['[', '](https://)', 'text'] },
  { label: '</>', title: 'Inline code', wrap: ['`', '`', 'code'] },
  { label: 'Code block', title: 'Code block', wrap: ['\n```\n', '\n```\n', 'code'] },
  { label: 'Quote', title: 'Quote', line: '> ' },
  { label: 'List', title: 'Bulleted list', line: '- ' },
  { label: 'Image', title: 'Image (link to an image you host, e.g. on Imgur)', wrap: ['![', '](https://i.imgur.com/your-image.png)', 'describe the image'] },
];

/** Problems with image links that would show up broken or be dropped. Pure so it is cheap to run on every keystroke. */
function imageHints(md: string): string[] {
  const out: string[] = [];
  const imgs = [...md.matchAll(/!\[([^\]]*)\]\(\s*([^)\s]*)/g)];
  if (imgs.some((m) => /^https?:\/\/(www\.)?imgur\.com\//i.test(m[2])))
    out.push('That Imgur link is a page link. Right-click the image, choose Copy image address, and use the direct link (it starts with i.imgur.com).');
  if (imgs.some((m) => /^http:\/\//i.test(m[2]))) out.push('An image uses http. Use an https link, or it will be removed.');
  if (imgs.some((m) => /^i\.imgur\.com\/your-image/i.test(m[2].replace(/^https?:\/\//, '')))) out.push('Replace the placeholder image link (your-image.png) with your own.');
  if (imgs.some((m) => !m[1].trim())) out.push('Add a short description to every image (the text inside the square brackets).');
  return out;
}

/** One editor for readers' submissions (mode=author) and the owner's own posts (mode=owner). */
export function ArticleEditor({ a, topics, author, mode, guest, guidelines, action: save, backHref }: Props) {
  const owner = mode === 'owner';
  const [state, action, pending] = useActionState(save, undefined);
  const [slug, setSlug] = useState(a?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!a);
  const [title, setTitle] = useState(a?.title ?? '');
  const [summary, setSummary] = useState(a?.summary ?? '');
  const [body, setBody] = useState(a?.bodyMd ?? '');
  const [topic, setTopic] = useState(a?.topicSlug ?? topics[0]?.slug ?? '');
  const [alt, setAlt] = useState(a?.heroAlt ?? '');
  const [view, setView] = useState<View>('write');
  const [settings, setSettings] = useState(false);
  const [heroSrc, setHeroSrc] = useState<string | null>(a?.heroUrl ?? null);
  const [html, setHtml] = useState('');
  const [limited, setLimited] = useState(false);
  const [dirty, setDirty] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const draftBtn = useRef<HTMLButtonElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const blobUrl = useRef<string | null>(null);

  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  const mins = Math.max(1, Math.round(words / 230));
  const hints = imageHints(body);
  const topicName = topics.find((t) => t.slug === topic)?.name ?? topic;

  // Preview: debounced server render, only while a preview is visible.
  useEffect(() => {
    if (view === 'write') return;
    let live = true;
    const t = setTimeout(() => { previewMarkdown(body, owner, a?.id).then((r) => { if (!live) return; setLimited(!!r.limited); if (!r.limited) setHtml(r.html); }).catch(() => {}); }, 600);
    return () => { live = false; clearTimeout(t); };
  }, [view, body, owner, a?.id]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(() => () => { if (blobUrl.current) URL.revokeObjectURL(blobUrl.current); }, []);
  useEffect(() => {
    if (!state?.error) return;
    setDirty(true);
    // React clears the (uncontrolled) file input after a failed action; drop the stale local preview too.
    if (blobUrl.current) { URL.revokeObjectURL(blobUrl.current); blobUrl.current = null; setHeroSrc(a?.heroUrl ?? null); }
  }, [state, a?.heroUrl]);

  // Grow the textarea with its content.
  useEffect(() => {
    const el = ta.current; if (!el) return;
    el.style.height = 'auto'; el.style.height = `${Math.max(420, el.scrollHeight)}px`;
  }, [body, view]);

  const edit = (t: (typeof TOOLS)[number]) => {
    const el = ta.current; if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    let next: string, from: number, to: number;
    if (t.line) {
      const start = value.lastIndexOf('\n', s - 1) + 1;
      const block = value.slice(start, e).split('\n').map((l) => t.line + l).join('\n');
      next = value.slice(0, start) + block + value.slice(e); from = start; to = start + block.length;
    } else {
      const [pre, post, ph] = t.wrap!;
      const sel = value.slice(s, e) || ph;
      next = value.slice(0, s) + pre + sel + post + value.slice(e); from = s + pre.length; to = from + sel.length;
    }
    setBody(next); setDirty(true);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(from, to); });
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key === 'b') { e.preventDefault(); edit(TOOLS[2]); }
    else if (mod && e.key === 'i') { e.preventDefault(); edit(TOOLS[3]); }
    else if (mod && e.key === 'k') { e.preventDefault(); edit(TOOLS[4]); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget, s = el.selectionStart;
      setBody(el.value.slice(0, s) + '  ' + el.value.slice(el.selectionEnd)); setDirty(true);
      requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2));
    }
  };
  const onFormKey = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); form.current?.requestSubmit(draftBtn.current); }
  };

  const onHero = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (blobUrl.current) URL.revokeObjectURL(blobUrl.current);
    blobUrl.current = f ? URL.createObjectURL(f) : null;
    setHeroSrc(blobUrl.current ?? a?.heroUrl ?? null); setDirty(true);
  };
  const touch = <T,>(set: (v: T) => void) => (v: T) => { set(v); setDirty(true); };
  const onTitle = (v: string) => { setTitle(v); setDirty(true); if (owner && !slugTouched) setSlug(slugify(v)); };
  const published = a?.status === 'published';
  const field = owner ? 'status' : 'intent';
  // Required/pattern errors on hidden controls (closed Settings, inactive tab) would block submit silently: reveal them.
  const onInvalid = (e: React.FormEvent) => {
    const el = e.target as HTMLInputElement;
    if (el.closest('.editor-settings')) setSettings(true);
    else if (view === 'preview') setView('write');
    else return;
    requestAnimationFrame(() => { el.focus(); el.reportValidity(); });
  };

  const preview = (
    <div className="editor-preview">
      <p className="editor-banner">{limited ? 'Preview paused: too many requests. Showing the last render.' : owner ? 'Public preview. This is how readers will see it.' : 'Public preview. This is how readers will see it once approved.'}</p>
      <header className="article-head">
        <span className="tag">{topicName}</span>
        <h1>{title || 'Untitled'}</h1>
        {summary && <p className="summary">{summary}</p>}
        <div className="byline"><span className="avatar" aria-hidden="true">{author[0]}</span><span><b>{author}</b>{guest ? ' (guest author)' : ''}<br />{mins} min read</span></div>
      </header>
      {heroSrc && <figure className="lead-img">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={heroSrc} alt={alt} /></figure>}
      <article className="prose">{body.trim() ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <p className="meta">Nothing to preview yet.</p>}</article>
    </div>
  );

  return (
    <form ref={form} className="editor" action={action} onKeyDown={onFormKey} onSubmit={() => setDirty(false)} onInvalidCapture={onInvalid}>
      {a && <input type="hidden" name="id" value={a.id} />}
      <div className="editor-bar">
        <Link href={backHref} className="editor-back" onClick={(e) => { if (dirty && !window.confirm('Discard unsaved changes?')) e.preventDefault(); }}>← Back</Link>
        <span className="editor-status">{published ? 'Published' : a?.status === 'pending' ? 'Pending review' : a?.status === 'rejected' ? 'Changes requested' : 'Draft'}{dirty ? ' · unsaved' : ''}</span>
        <div className="editor-tabs" role="tablist" aria-label="Editor view">
          {(['write', 'preview', 'split'] as const).map((v) => (
            <button key={v} type="button" role="tab" aria-selected={view === v} className={v === 'split' ? 'wide-only' : ''} onClick={() => setView(v)}>{v[0].toUpperCase() + v.slice(1)}</button>
          ))}
        </div>
        <div className="editor-actions">
          <button type="button" className="btn" aria-expanded={settings} onClick={() => setSettings((o) => !o)}>Settings</button>
          <SubmitButton ref={draftBtn} className="btn" name={field} value={owner ? 'keep' : 'draft'} working="Saving…">{owner ? 'Save' : a?.status === 'pending' ? 'Withdraw to draft' : 'Save draft'}</SubmitButton>
          <SubmitButton className="btn primary" name={field} value={owner ? 'published' : 'submit'} working={owner ? 'Publishing…' : 'Submitting…'}>{owner ? (published ? 'Update' : 'Publish') : a?.status === 'pending' ? 'Update submission' : 'Submit for review'}</SubmitButton>
        </div>
      </div>

      {!owner && a?.status === 'pending' && <p className="editor-note">In review. “Update submission” saves your changes and keeps it in review; “Withdraw to draft” takes it out of review.</p>}
      {a?.reviewNote && <p className="editor-note"><b>Editor note:</b> {a.reviewNote}</p>}
      {state?.error && <p className="err" role="alert">{state.error}</p>}

      <div className={`editor-main view-${view}`}>
        <div className="editor-write">
          <input className="editor-title" name="title" value={title} onChange={(e) => onTitle(e.target.value)} placeholder="Title" maxLength={140} required aria-label="Title" />
          <div className="editor-summary">
            <input name="summary" value={summary} onChange={(e) => touch(setSummary)(e.target.value)} placeholder="One-line summary shown under the title and in search results" maxLength={240} required aria-label="Summary" />
            <span>{summary.length}/240</span>
          </div>
          <div className="editor-toolbar" role="toolbar" aria-label="Formatting">
            {TOOLS.map((t) => <button key={t.label} type="button" title={t.title} aria-label={t.title} onClick={() => edit(t)}>{t.label}</button>)}
          </div>
          <textarea ref={ta} className="editor-body" name="body" value={body} onChange={(e) => touch(setBody)(e.target.value)} onKeyDown={onKey} placeholder={owner ? 'Write in Markdown. Raw HTML is allowed for you.' : 'Start anywhere. What made you build this? Write it the way you would tell a friend. Markdown works; HTML is removed.'} maxLength={60000} required aria-label="Body (Markdown)" />
          {hints.map((h) => <p key={h} className="editor-hint" role="status">{h}</p>)}
          <p className="editor-count">{words} words · {mins} min read · {body.length.toLocaleString()}/60,000</p>
        </div>
        <div className="editor-pane">{preview}</div>

        <aside className={`editor-settings${settings ? ' open' : ''}`} aria-label="Article settings">
          <h2>Settings</h2>
          {owner && <label>Slug<input name="slug" value={slug} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); setDirty(true); }} pattern="[a-z0-9]+(-[a-z0-9]+)*" required /></label>}
          <label>Topic<select name="topic" value={topic} onChange={(e) => touch(setTopic)(e.target.value)}>{topics.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select></label>
          <label>Hero image
            <input name="hero" type="file" accept="image/png,image/jpeg,image/webp" onChange={onHero} />
            <small>The headline image is the only image we host. PNG, JPEG or WebP under {LIMITS.heroMb} MB, converted to a small WebP.</small>
          </label>
          {heroSrc && <>{/* eslint-disable-next-line @next/next/no-img-element */}<img className="editor-hero" src={heroSrc} alt="" /></>}
          <label>Hero alt text<input name="heroAlt" value={alt} onChange={(e) => touch(setAlt)(e.target.value)} maxLength={200} /></label>
          {owner && published && <SubmitButton className="btn" name="status" value="draft" working="Unpublishing…">Unpublish (back to draft)</SubmitButton>}
          {guidelines && (
            <details className="guidelines">
              <summary>Writing guidelines</summary>
              <p>{PRINCIPLE}</p>
              <p>No template. Write it your way. {HEART[0].title}. {HEART[1].title}. {HEART[2].title}.</p>
              <p><b>Images inside the article:</b> we do not host these. Upload them to Imgur (or any public host) and paste the https link with the Image button. <Link href="/write-for-us#images">How</Link></p>
              <ol>{RULES.map((r) => <li key={r.id}><b>{r.title}.</b> {r.text}</li>)}</ol>
              <p><Link href="/write-for-us">Read the full writing guide</Link></p>
            </details>
          )}
          {!owner && <p className="meta">Drafts are private. Submitted articles are reviewed before they appear. Only things you actually built or ran, please.</p>}
        </aside>
      </div>
    </form>
  );
}
