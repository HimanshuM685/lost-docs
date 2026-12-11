import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pageInfo } from './paginate';
import { getTopic, TOPICS } from './topics';

test('topics are unique, described, and in the order of their sort key', () => {
  assert.equal(new Set(TOPICS.map((t) => t.slug)).size, TOPICS.length);
  TOPICS.forEach((t, i) => { assert.equal(t.sort, i); assert.ok(t.blurb.length > 30); assert.ok(!/[–—]/.test(t.blurb)); });
  assert.equal(getTopic('devops')?.name, 'DevOps');
  assert.equal(getTopic('nope'), undefined);
});

test('pageInfo clamps and flags out of range', () => {
  assert.deepEqual(pageInfo(0, undefined), { page: 1, pages: 1, offset: 0, outOfRange: false });
  assert.deepEqual(pageInfo(25, '2'), { page: 2, pages: 3, offset: 12, outOfRange: false });
  assert.equal(pageInfo(25, '9').page, 3);
  assert.equal(pageInfo(25, '9').outOfRange, true);
  assert.equal(pageInfo(25, '-4').page, 1);
  assert.equal(pageInfo(25, 'abc').page, 1);
  assert.equal(pageInfo(12, '2').pages, 1);
});
