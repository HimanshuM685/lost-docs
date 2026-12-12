import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toThread, withMe, type CommentRow } from './engagement-types';

const row = (o: Partial<CommentRow> & { id: number }): CommentRow => ({ parentId: null, userId: 'u1', createdAt: new Date('2026-01-01'), body: 'hi', name: 'Ann', image: null, email: 'ann@x.com', ...o });

test('threads replies, never leaks email, badges owner and author', () => {
  const t = toThread([row({ id: 1, userId: 'o', email: 'Owner@x.com' }), row({ id: 2, parentId: 1, userId: 'a' }), row({ id: 3, name: null })], { authorId: 'a', isOwnerPost: false }, 'owner@x.com');
  assert.equal(t.length, 2);
  assert.equal(t[0].badge, 'owner');
  assert.equal(t[0].replies[0].badge, 'author');
  assert.equal(t[1].name, 'Reader');
  assert.ok(!JSON.stringify(t).includes('@'));
});

test('withMe marks own and reported comments, signed out marks nothing', () => {
  const p = { likes: 1, dislikes: 0, total: 2, comments: toThread([row({ id: 1, userId: 'me' }), row({ id: 2, parentId: 1, userId: 'x' })], undefined) };
  const e = withMe(p, { userId: 'me', mine: 1, bookmarked: true, reportedIds: [2] });
  assert.ok(e.signedIn && e.comments[0].mine && !e.comments[0].replies[0].mine && e.comments[0].replies[0].reported);
  const out = withMe(p, { userId: null, mine: 0, bookmarked: false, reportedIds: [] });
  assert.ok(!out.signedIn && !out.comments[0].mine);
});
