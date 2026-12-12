import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPrompt, parseReview } from './classify';

const ok = { fit: 'partial', category: 'systems', newCategory: null, reason: 'A compiler walkthrough.', notes: [{ rule: 'R3', quote: 'her name', why: 'names a person' }], tech: 'thin', rewriteNote: 'Remove the name.', rejectNote: '' };

test('parseReview accepts valid, rejects unknown category/rule, old shape and junk', () => {
  assert.equal(parseReview(JSON.stringify(ok))?.category, 'systems');
  assert.equal(parseReview({ ...ok, fit: 'none', category: null, newCategory: 'Nature' })?.newCategory, 'Nature');
  assert.equal(parseReview({ ...ok, category: 'nope' }), null);
  assert.equal(parseReview({ ...ok, notes: [{ rule: 'R99', quote: '', why: '' }] }), null);
  assert.equal(parseReview({ topic: 'systems', verdict: 'ok', recommendation: 'approve' }), null);
  assert.equal(parseReview('not json'), null);
});

test('buildPrompt delimits untrusted text, forbids decisions and truncates', () => {
  const p = buildPrompt({ title: 'T', summary: 'S', body: 'x'.repeat(50_000) });
  assert.ok(p.includes('<<<SUBMISSION') && p.includes('SUBMISSION>>>') && p.includes('R3') && p.includes('stories'));
  assert.ok(p.includes('never recommend'));
  assert.ok(p.length < 30_000);
});

test('parseReview cuts over-long strings instead of rejecting the whole review', () => {
  const r = parseReview({ ...ok, fit: 'none', category: null, newCategory: 'N'.repeat(80), reason: 'r'.repeat(900), rewriteNote: 'f'.repeat(1200), rejectNote: 'g'.repeat(900), notes: [{ rule: 'R1', quote: 'q'.repeat(500), why: 'w' }] });
  assert.ok(r);
  assert.equal(r.newCategory?.length, 40);
  assert.equal(r.reason.length, 500);
  assert.equal(r.rewriteNote.length, 1000);
  assert.equal(r.rejectNote.length, 600);
  assert.equal(r.notes[0].quote.length, 300);
});

test('older stored reviews without the new fields still parse, with empty drafts', () => {
  const { tech: _t, rewriteNote: _r, rejectNote: _j, ...old } = ok;
  const r = parseReview(old);
  assert.ok(r);
  assert.equal(r.rewriteNote, '');
  assert.equal(r.tech, 'solid');
});

test('buildPrompt carries measured code facts and the placement rule', () => {
  const p = buildPrompt({ title: 'T', summary: 'S', body: 'story\n\n```sh\nls\n```\n' });
  assert.ok(p.includes('1 code block') && p.includes('Thin tech -> Stories'));
});
