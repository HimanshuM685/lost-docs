import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderMarkdown } from './markdown';

test('ad marker goes between h2s, never inside code', async () => {
  const md = '## A\n\ntext\n\n```\n## not heading\n```\n\n## B\n\n## C\n';
  const { html, headings } = await renderMarkdown(md);
  assert.equal(headings.length, 3);
  assert.equal((html.match(/data-ad="mid"/g) ?? []).length, 1);
  assert.ok(html.indexOf('data-ad="mid"') > html.indexOf('</pre>'));
});

test('untrusted markdown is sanitized', async () => {
  const md = '<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[a](javascript:alert(1)) [b](https://ok.com)\n\n<div class="callout">x</div>';
  const { html } = await renderMarkdown(md, { trusted: false });
  for (const bad of ['<script', 'onerror', 'javascript:', 'class="callout"']) assert.ok(!html.includes(bad), bad);
  assert.ok(html.includes('rel="nofollow ugc'));
});

test('trusted markdown keeps callouts', async () => {
  const { html } = await renderMarkdown('<div class="callout">x</div>', { trusted: true });
  assert.ok(html.includes('class="callout"'));
});

test('reader images: https only, lazy, no referrer; trusted owner images untouched', async () => {
  const md = '![ok](https://i.imgur.com/a.png)\n\n![plain](http://example.com/a.png)\n\n![data](data:image/png;base64,AAAA)\n\n![rel](/x.png)';
  const { html } = await renderMarkdown(md, { trusted: false });
  assert.ok(html.includes('src="https://i.imgur.com/a.png"'));
  for (const attr of ['loading="lazy"', 'decoding="async"', 'referrerpolicy="no-referrer"']) assert.ok(html.includes(attr), attr);
  for (const bad of ['http://example.com', 'data:image', 'src="/x.png"']) assert.ok(!html.includes(bad), bad);
  const t = await renderMarkdown('![ok](http://example.com/a.png)', { trusted: true });
  assert.ok(t.html.includes('http://example.com/a.png'));
});

test('code: known languages are highlighted, unknown ones fall back to plain text', async () => {
  const { html } = await renderMarkdown('```ts\nconst a = 1;\n```\n\n```not-a-language\nhello <b>\n```\n\n```\nplain\n```');
  assert.ok(/shiki[^>]*>.*--shiki-light/s.test(html));
  assert.ok(html.includes('hello') && html.includes('plain') && !html.includes('<b>'));
});
