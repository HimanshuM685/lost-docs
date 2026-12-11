import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOwnerUser } from './roles';

test('owner needs verified matching email', () => {
  const o = 'me@x.com';
  assert.ok(isOwnerUser({ email: 'ME@x.com', emailVerified: true }, o));
  assert.ok(!isOwnerUser({ email: 'me@x.com', emailVerified: false }, o));
  assert.ok(!isOwnerUser({ email: 'other@x.com', emailVerified: true }, o));
  assert.ok(!isOwnerUser(null, o));
  assert.ok(!isOwnerUser({ email: 'me@x.com', emailVerified: true }, ''));
  assert.ok(!isOwnerUser({ email: 'me@x.com', emailVerified: true }, undefined));
});
