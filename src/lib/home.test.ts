import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Card } from './articles';
import { buildHome } from './home';
import { timeAgo } from './time';

const topics = ['cloud', 'devops', 'web3', 'agents'];
const mk = (n: number): Card[] => Array.from({ length: n }, (_, i) => ({
  id: i + 1, slug: `a${i}`, title: `T${i}`, summary: 's', topicSlug: topics[i % 4], publishedAt: new Date(2026, 11, 11 - i),
  authorId: 'x', isOwnerPost: true, heroUrl: null, heroAlt: '', heroW: null, heroH: null,
}));

test('0 and 1 article degrade cleanly', () => {
  assert.deepEqual(buildHome([]), { lead: null, secondary: [], latest: [], topics: [] });
  const h = buildHome(mk(1));
  assert.equal(h.lead?.id, 1); assert.equal(h.secondary.length + h.latest.length + h.topics.length, 0);
});

test('40 articles: hero 1+2, latest 8, topic blocks exclude hero and cap at 4 items', () => {
  const h = buildHome(mk(40));
  assert.equal(h.secondary.length, 2); assert.equal(h.latest.length, 8); assert.equal(h.topics.length, 4);
  const hero = new Set([h.lead!.id, ...h.secondary.map((a) => a.id)]);
  for (const t of h.topics) {
    assert.ok(t.rest.length <= 3);
    for (const a of [t.featured, ...t.rest]) { assert.ok(!hero.has(a.id)); assert.equal(a.topicSlug, t.slug); }
  }
});

test('empty topics are skipped', () => {
  const only = mk(8).filter((a) => a.topicSlug === 'cloud' || a.id <= 3);
  assert.ok(buildHome(only).topics.every((t) => t.slug === 'cloud'));
});

test('timeAgo', () => {
  const now = Date.UTC(2026, 11, 11, 12);
  assert.equal(timeAgo(new Date(now - 30_000), now), 'just now');
  assert.equal(timeAgo(new Date(now - 2 * 3600_000), now), '2 hours ago');
  assert.equal(timeAgo(new Date(now - 3 * 86400_000), now), '3 days ago');
  assert.equal(timeAgo(new Date(now - 9 * 86400_000), now), '2 Dec 2026');
  assert.equal(timeAgo(null, now), '');
});
