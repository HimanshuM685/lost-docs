import assert from 'node:assert/strict';
import { test } from 'node:test';
import { oldTopicPage, topicHref } from './paginate';

test('topicHref keeps page 1 on the plain URL', () => {
  assert.equal(topicHref('cloud'), '/topics/cloud');
  assert.equal(topicHref('cloud', 1), '/topics/cloud');
  assert.equal(topicHref('cloud', 3), '/topics/cloud/page/3');
});

test('old ?page= links move to the new path, and nothing loops', () => {
  assert.equal(oldTopicPage('/topics/cloud', '2'), '/topics/cloud/page/2');
  for (const bad of ['1', '0', '-1', 'abc', '', '99999', '2x']) assert.equal(oldTopicPage('/topics/cloud', bad), '/topics/cloud');
  assert.equal(oldTopicPage('/topics/cloud', null), null);
  assert.equal(oldTopicPage('/topics/cloud/page/2', '2'), null);
  assert.equal(oldTopicPage('/search', '2'), null);
});
