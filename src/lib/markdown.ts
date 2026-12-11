import rehypeShiki from '@shikijs/rehype';
import rehypeSlug from 'rehype-slug';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import type { Root, Element } from 'hast';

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

export async function renderMarkdown(md: string, { ads = true } = {}) {
  const headings: Heading[] = [];
  const collect = () => (tree: Root) => {
    for (const n of tree.children)
      if (n.type === 'element' && n.tagName === 'h2') headings.push({ id: String(n.properties.id), text: text(n) });
  };
  const p = unified().use(remarkParse).use(remarkGfm).use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeSlug).use(collect).use(rehypeShiki, { theme: 'github-light' });
  if (ads) p.use(rehypeAd);
  const html = String(await p.use(rehypeStringify, { allowDangerousHtml: true }).process(md));
  return { html, headings };
}
