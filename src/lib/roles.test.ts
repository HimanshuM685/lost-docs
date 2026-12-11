import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOwnerUser, ownerStatus } from './roles';

test('owner needs verified matching email', () => {
  const o = 'me@x.com';
  assert.ok(isOwnerUser({ email: 'ME@x.com', emailVerified: true }, o));
  assert.ok(!isOwnerUser({ email: 'me@x.com', emailVerified: false }, o));
  assert.ok(!isOwnerUser({ email: 'other@x.com', emailVerified: true }, o));
  assert.ok(!isOwnerUser(null, o));
  assert.ok(!isOwnerUser({ email: 'me@x.com', emailVerified: true }, ''));
  assert.ok(!isOwnerUser({ email: 'me@x.com', emailVerified: true }, undefined));
});

test('ownerStatus: link only for verified owner with a good path', () => {
  const env = { OWNER_EMAIL: 'me@x.com', OWNER_PATH: 'a'.repeat(24) };
  assert.deepEqual(ownerStatus({ email: 'Me@x.com', emailVerified: true }, env), { state: 'owner', path: `/${'a'.repeat(24)}` });
  assert.equal(ownerStatus({ email: 'other@x.com', emailVerified: true }, env).state, 'reader');
  assert.equal(ownerStatus(null, env).state, 'reader');
  assert.equal(ownerStatus({ email: 'me@x.com', emailVerified: false }, env).state, 'misconfigured');
  assert.equal(ownerStatus({ email: 'me@x.com', emailVerified: true }, { ...env, OWNER_PATH: 'short' }).state, 'misconfigured');
  assert.equal(ownerStatus({ email: 'me@x.com', emailVerified: true }, { OWNER_EMAIL: 'me@x.com' }).state, 'misconfigured');
  assert.equal(ownerStatus({ email: 'me@x.com', emailVerified: true }, {}).state, 'reader');
});
