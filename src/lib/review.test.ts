import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { asCommentOp, canTransition, positiveInt } from './review';

test('only pending articles can be approved, rejected or sent back', () => {
  for (const d of ['approve', 'reject', 'rewrite'] as const) {
    assert.ok(canTransition('pending', d));
    for (const s of ['draft', 'published', 'rejected']) assert.equal(canTransition(s, d), false);
  }
  assert.equal(canTransition('published', 'set_topic'), false);
  assert.ok(canTransition('draft', 'set_topic'));
});

test('positiveInt and asCommentOp reject junk', () => {
  assert.equal(positiveInt('12'), 12);
  for (const bad of ['0', '-1', 'NaN', '1e3', '', null, undefined, '12abc', '99999999999']) assert.equal(positiveInt(bad), null);
  assert.equal(asCommentOp('hide'), 'hide');
  assert.equal(asCommentOp('restore'), null);
});

test('every exported owner action starts by calling requireOwner', () => {
  const src = readFileSync(new URL('../app/owner-zone/actions.ts', import.meta.url), 'utf8');
  const fns = src.split(/^export async function /m).slice(1);
  assert.ok(fns.length >= 8);
  for (const f of fns) assert.match(f.slice(f.indexOf('{')), /^\{\s*(const \w+ = )?await requireOwner\(\)/, f.split('(')[0]);
});
