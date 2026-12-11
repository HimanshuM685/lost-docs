import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPrompt, parseReview } from './classify';

const ok = { topic: 'systems', confidence: 0.9, topicReason: 'compiler', verdict: 'flag', violations: [{ rule: 'R3', quote: 'her name', why: 'names a person' }], recommendation: 'rewrite', authorFeedback: 'Remove the name.' };

test('parseReview accepts valid, rejects unknown topic/rule and junk', () => {
  assert.equal(parseReview(JSON.stringify(ok))?.topic, 'systems');
  assert.equal(parseReview({ ...ok, topic: 'nope' }), null);
  assert.equal(parseReview({ ...ok, violations: [{ rule: 'R99', quote: '', why: '' }] }), null);
  assert.equal(parseReview('not json'), null);
});

test('buildPrompt delimits untrusted text, lists rules and truncates', () => {
  const p = buildPrompt({ title: 'T', summary: 'S', body: 'x'.repeat(50_000) });
  assert.ok(p.includes('<<<SUBMISSION') && p.includes('SUBMISSION>>>') && p.includes('R3') && p.includes('stories'));
  assert.ok(p.length < 30_000);
});
