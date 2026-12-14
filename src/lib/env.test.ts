import assert from 'node:assert/strict';
import { test } from 'node:test';
import { need } from './env';

test('need', () => {
  assert.equal(need('A', 1, { A: ' x ' }), ' x '); // returned untouched: trimming would change a cookie secret
  assert.throws(() => need('A', 1, {}), /Missing env var A/);
  assert.throws(() => need('A', 1, { A: '  ' }), /Missing env var A/);
  assert.throws(() => need('S', 32, { S: 'short' }), /at least 32/);
});
