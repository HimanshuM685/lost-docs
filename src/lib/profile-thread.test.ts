import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkDisplayName, checkUsername } from './profile';
import { lowercaseProfile } from './username';
import { buildThread, shouldAutoHide } from './thread';
import { nextTheme, parseTheme } from './theme';

const o = { isOwner: false, ownerName: 'Himanshu Malik' };

test('display name rules', () => {
  assert.deepEqual(checkDisplayName('  Asha   Rao ', o), { ok: true, name: 'Asha Rao' });
  assert.equal(checkDisplayName('A', o).ok, false);
  assert.equal(checkDisplayName('x'.repeat(41), o).ok, false);
  assert.equal(checkDisplayName('<script>alert(1)</script>', o).ok, false);
  assert.equal(checkDisplayName('Line\nBreak', o).ok, true); // whitespace collapses to one line
  assert.equal(checkDisplayName('Admin', o).ok, false);
  assert.equal(checkDisplayName('Lost  Docs', o).ok, false);
  assert.equal(checkDisplayName('himanshu-malik', o).ok, false);
  assert.equal(checkDisplayName('Himanshu Malik', { ...o, isOwner: true }).ok, true);
  assert.equal(checkDisplayName(42, o).ok, false);
});

const c = (id: number, parentId: number | null) => ({ id, parentId, userId: 'u', createdAt: new Date(2026, 0, id) });

test('thread: one level, reply-to-reply flattens, orphans dropped', () => {
  const t = buildThread([c(1, null), c(2, 1), c(3, 2), c(4, null), c(5, 99)]);
  assert.deepEqual(t.map((x) => [x.id, x.replies.map((r) => r.id)]), [[1, [2, 3]], [4, []]]);
});

test('auto-hide threshold', () => {
  assert.equal(shouldAutoHide(2, 'visible'), false);
  assert.equal(shouldAutoHide(3, 'visible'), true);
  assert.equal(shouldAutoHide(5, 'hidden'), false);
});

test('theme cycle and parse', () => {
  assert.deepEqual(['auto', 'light', 'dark'].map((t) => nextTheme(t as never)), ['light', 'dark', 'auto']);
  assert.equal(parseTheme('dark'), 'dark');
  assert.equal(parseTheme('purple'), 'auto');
  assert.equal(parseTheme(null), 'auto');
});

test('nextNameChange: free when never changed, locked for 30 days after', async () => {
  const { nextNameChange } = await import('./profile');
  const now = new Date('2026-12-20T00:00:00Z');
  assert.deepEqual(nextNameChange(null, now), { allowed: true, unlocksAt: null });
  const recent = nextNameChange(new Date('2026-12-01T00:00:00Z'), now);
  assert.equal(recent.allowed, false);
  assert.equal(recent.unlocksAt?.toISOString(), '2026-12-31T00:00:00.000Z');
  assert.equal(nextNameChange(new Date('2026-11-20T00:00:00Z'), now).allowed, true);
});

test('checkDisplayName rejects links, emails and number-only names', async () => {
  const { checkDisplayName } = await import('./profile');
  const o = { isOwner: false, ownerName: 'Someone Else' };
  for (const bad of ['check my.com', 'www.spam', 'https://x', 'a@b.co', '12345', 'x']) assert.equal(checkDisplayName(bad, o).ok, false, bad);
  for (const good of ['Ada Lovelace', 'node_fan', "O'Neil", 'Priya 2']) assert.equal(checkDisplayName(good, o).ok, true, good);
});

test('profile links lowercase usernames only', () => {
  assert.equal(lowercaseProfile('/u/Asha'), '/u/asha');
  for (const same of ['/u/asha', '/U/asha', '/u/Asha/x', '/articles/Asha', '/u/3F2504E0-4F89-11D3-9A0C-0305E82C3301']) assert.equal(lowercaseProfile(same), null, same);
});

test('username rules', () => {
  assert.deepEqual(checkUsername('  Asha_Rao1 ', o), { ok: true, name: 'asha_rao1' });
  assert.equal(checkUsername('abc', o).ok && checkUsername('x'.repeat(20), o).ok, true);
  for (const bad of ['ab', 'x'.repeat(21), 'asha rao', 'asha-rao', 'asha.rao', 'ashà', '12345', '___', '', null, 42, 'admin', 'Lost_Docs', 'himanshu_malik']) assert.equal(checkUsername(bad, o).ok, false, String(bad));
  assert.equal(checkUsername('himanshu_malik', { ...o, isOwner: true }).ok, true);
});
