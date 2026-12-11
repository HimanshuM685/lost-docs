import assert from 'node:assert/strict';
import { test } from 'node:test';
import { slugRe, slugify } from './slug';

test('slugify always yields a valid slug, even when the 60-char cut lands on a dash', () => {
  const t = `${'a'.repeat(59)} b`;
  assert.ok(slugRe.test(slugify(t)));
  assert.equal(slugify('  Hello, World!  '), 'hello-world');
  assert.equal(slugify('!!!'), 'article');
});
