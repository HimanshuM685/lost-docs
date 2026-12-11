import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coverTone } from './cover';
import { TOPICS } from './topics';

test('every topic has a tone, adjacent topics differ, unknown falls back to teal', () => {
  const tones = TOPICS.map((t) => coverTone(t.slug));
  tones.forEach((t, i) => i > 0 && assert.notEqual(t, tones[i - 1]));
  assert.equal(new Set(tones).size, 4); // four tones shared across all topics
  assert.equal(coverTone('nope'), 'teal');
});
