import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accountState, emailMatches, phraseMatches } from './account-state';

test('account state from delete_after', () => {
  const now = new Date('2026-12-21T00:00:00Z');
  assert.equal(accountState(null, now), 'active');
  assert.equal(accountState(new Date('2027-01-04T00:00:00Z'), now), 'pending');
  assert.equal(accountState('2026-12-20T23:59:59Z', now), 'expired');
  assert.equal(accountState(now, now), 'expired');
});

test('deletion confirmations', () => {
  assert.ok(emailMatches('  Asha@Example.com ', 'asha@example.com'));
  assert.ok(!emailMatches('asha@example.co', 'asha@example.com'));
  assert.ok(!emailMatches('', 'asha@example.com'));
  for (const ok of ['delete my account', ' Delete  My Account ']) assert.ok(phraseMatches(ok), ok);
  for (const bad of ['delete account', 'delete my account!', '', null]) assert.ok(!phraseMatches(bad), String(bad));
});
