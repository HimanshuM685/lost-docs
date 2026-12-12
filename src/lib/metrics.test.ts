import assert from 'node:assert/strict';
import { test } from 'node:test';
import { articleMetrics } from './metrics';

test('counts fenced blocks and code share; backticks in prose are not blocks', () => {
  const md = '## Title\n\nSome words here.\n\n```bash\nnpm install\nnpm test\n```\n\nUse `foo` and `bar`.\n\n~~~\nplain\n~~~\n';
  const m = articleMetrics(md);
  assert.equal(m.codeBlocks, 2);
  assert.equal(m.inlineCode, 2);
  assert.equal(m.headings, 1);
  assert.ok(m.codeShare > 0.1 && m.codeShare < 0.6);
});

test('no code means zero blocks; empty body is safe; unclosed fence counts', () => {
  assert.equal(articleMetrics('just a story about someone').codeBlocks, 0);
  assert.deepEqual(articleMetrics(''), { words: 0, codeBlocks: 0, inlineCode: 0, codeShare: 0, headings: 0 });
  assert.equal(articleMetrics('intro\n\n```js\nlet x = 1').codeBlocks, 1);
});
