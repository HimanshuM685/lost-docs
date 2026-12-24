import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jsonLd } from './json-ld';

test('jsonLd cannot break out of a script tag and keeps the data intact', () => {
  const ld = { headline: '</script><script>alert(1)</script>', description: '<!-- <SCRIPT>', author: { name: 'A & "B" </ScRiPt >' } };
  const out = jsonLd(ld);
  assert.ok(!out.includes('<'));
  assert.deepEqual(JSON.parse(out), ld);
});
