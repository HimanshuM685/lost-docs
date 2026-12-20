import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flipBookmark, flipReaction, myCommentIds, toThread, withMe, type CommentRow } from './engagement-types';

const row = (o: Partial<CommentRow> & { id: number }): CommentRow => ({ parentId: null, userId: 'u1', createdAt: new Date('2026-01-01'), body: 'hi', name: 'Ann', username: null, image: null, email: 'ann@x.com', ...o });

test('threads replies, never leaks email, badges owner and author', () => {
  const t = toThread([row({ id: 1, userId: 'o', email: 'Owner@x.com' }), row({ id: 2, parentId: 1, userId: 'a' }), row({ id: 3, name: null, username: 'ann_1' })], { authorId: 'a', isOwnerPost: false }, 'owner@x.com');
  assert.equal(t.length, 2);
  assert.equal(t[0].badge, 'owner');
  assert.equal(t[0].replies[0].badge, 'author');
  assert.equal(t[1].name, 'Reader');
  assert.deepEqual([t[0].username, t[1].username], [null, 'ann_1']);
  assert.ok(!JSON.stringify(t).includes('@'));
});

test('withMe marks own and reported comments, signed out marks nothing', () => {
  const p = { likes: 1, dislikes: 0, total: 2, comments: toThread([row({ id: 1, userId: 'me' }), row({ id: 2, parentId: 1, userId: 'x' })], undefined) };
  const e = withMe(p, { userId: 'me', mine: 1, bookmarked: true, reportedIds: [2] });
  assert.ok(e.signedIn && e.comments[0].mine && !e.comments[0].replies[0].mine && e.comments[0].replies[0].reported);
  const out = withMe(p, { userId: null, mine: 0, bookmarked: false, reportedIds: [] });
  assert.ok(!out.signedIn && !out.comments[0].mine);
});

test('flipReaction switches, toggles off and keeps counts right', () => {
  const base = withMe({ likes: 2, dislikes: 1, total: 0, comments: [] }, { userId: 'me', mine: 0, bookmarked: false, reportedIds: [] });
  const liked = flipReaction(base, 1);
  assert.deepEqual([liked.mine, liked.likes, liked.dislikes], [1, 3, 1]);
  const disliked = flipReaction(liked, -1);
  assert.deepEqual([disliked.mine, disliked.likes, disliked.dislikes], [-1, 2, 2]);
  const off = flipReaction(disliked, -1);
  assert.deepEqual([off.mine, off.likes, off.dislikes], [0, 2, 1]);
  assert.equal(flipBookmark(base).bookmarked, true);
});

test('flipReaction never shows a negative count when the cached count lags', () => {
  const stale = withMe({ likes: 0, dislikes: 0, total: 0, comments: [] }, { userId: 'me', mine: 1, bookmarked: false, reportedIds: [] });
  assert.equal(flipReaction(stale, 1).likes, 0);
});

test('myCommentIds returns only the reader\'s own threads and replies', () => {
  const p = { likes: 0, dislikes: 0, total: 3, comments: toThread([row({ id: 1, userId: 'me' }), row({ id: 2, parentId: 1, userId: 'me' }), row({ id: 3, userId: 'x' })], undefined) };
  assert.deepEqual([...myCommentIds(withMe(p, { userId: 'me', mine: 0, bookmarked: false, reportedIds: [] }))].sort(), [1, 2]);
});
