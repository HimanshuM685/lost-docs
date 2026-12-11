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
