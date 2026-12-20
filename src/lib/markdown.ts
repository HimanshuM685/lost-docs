import rehypeShiki from '@shikijs/rehype';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeSlug from 'rehype-slug';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import type { Element, Root } from 'hast';

export type Heading = { id: string; text: string };

const text = (n: any): string => (n.type === 'text' ? n.value : (n.children ?? []).map(text).join(''));

/** Inserts the mid-article ad marker before the h2 nearest the middle. Never inside code. */
export function rehypeAd() {
  return (tree: Root) => {
    const h2s = tree.children.map((n, i) => (n.type === 'element' && n.tagName === 'h2' ? i : -1)).filter((i) => i > 0);
    if (h2s.length < 2) return;
    const marker: Element = { type: 'element', tagName: 'aside', properties: { className: ['ad'], dataAd: 'mid' }, children: [] };
    tree.children.splice(h2s[Math.floor(h2s.length / 2)], 0, marker);
  };
}

/** Untrusted links: no referrer, no SEO credit. */
function rehypeUgcLinks() {
  return (tree: Root) => {
    const walk = (n: any) => {
      if (n.type === 'element' && n.tagName === 'a') n.properties = { ...n.properties, rel: 'nofollow ugc noopener noreferrer', target: '_blank' };
      (n.children ?? []).forEach(walk);
    };
    walk(tree);
  };
}

/**
 * Image policy: we only store the hero image (see images.ts). Images inside an article are links to a host the author
 * controls. For reader content: https only, lazy, and no referrer so that host does not learn which article was read.
 */
function rehypeImages() {
  return (tree: Root) => {
    const walk = (n: any) => {
      if (n.type === 'element' && n.tagName === 'img') {
        const src = String(n.properties?.src ?? '');
        const { src: _drop, ...rest } = n.properties ?? {};
        n.properties = { ...rest, ...(/^https:\/\//i.test(src) ? { src } : {}), loading: 'lazy', decoding: 'async', referrerPolicy: 'no-referrer' };
      }
      (n.children ?? []).forEach(walk);
    };
    walk(tree);
  };
}

const schema = { ...defaultSchema, protocols: { ...defaultSchema.protocols, src: ['https'] } };

/**
 * trusted=true  : owner content, raw HTML allowed (callouts).
 * trusted=false : reader content, raw HTML dropped and output sanitized.
 */
export async function renderMarkdown(md: string, { trusted = false, ads = true } = {}) {
  const headings: Heading[] = [];
  const collect = () => (tree: Root) => {
    for (const n of tree.children) if (n.type === 'element' && n.tagName === 'h2') headings.push({ id: String(n.properties.id), text: text(n) });
  };
  const p = unified().use(remarkParse).use(remarkGfm).use(remarkRehype, { allowDangerousHtml: trusted });
  if (!trusted) p.use(rehypeSanitize, schema).use(rehypeUgcLinks).use(rehypeImages);
  p.use(rehypeSlug).use(collect).use(rehypeShiki, { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false, lazy: true, fallbackLanguage: 'text' });
  if (ads) p.use(rehypeAd);
  return { html: String(await p.use(rehypeStringify, { allowDangerousHtml: trusted }).process(md)), headings };
}
