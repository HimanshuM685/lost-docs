import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sanitizeAnalyticsEvent } from './analytics';

test('keeps normal public article and topic URLs intact', () => {
  assert.deepEqual(
    sanitizeAnalyticsEvent({ type: 'pageview', url: 'https://lostdocs.org/articles/postgres-locks?ref=rss#section' }),
    { type: 'pageview', url: 'https://lostdocs.org/articles/postgres-locks?ref=rss#section' },
  );
  assert.deepEqual(
    sanitizeAnalyticsEvent({ type: 'pageview', url: '/topics/databases?page=2' }),
    { type: 'pageview', url: '/topics/databases?page=2' },
  );
});

test('strips search query strings to honor privacy policy', () => {
  assert.deepEqual(
    sanitizeAnalyticsEvent({ type: 'pageview', url: 'https://lostdocs.org/search?q=secret+query' }),
    { type: 'pageview', url: 'https://lostdocs.org/search' },
  );
  assert.deepEqual(
    sanitizeAnalyticsEvent({ type: 'pageview', url: '/search?q=postgres&sort=new' }),
    { type: 'pageview', url: '/search' },
  );
});

test('strips auth verifier and transient notice query params', () => {
  assert.deepEqual(
    sanitizeAnalyticsEvent({
      type: 'pageview',
      url: 'https://lostdocs.org/account?neon_auth_session_verifier=abc&note=saved&tab=drafts',
    }),
    { type: 'pageview', url: 'https://lostdocs.org/account?tab=drafts' },
  );
  assert.deepEqual(
    sanitizeAnalyticsEvent({ type: 'event', url: '/login?code=oauth123&state=xyz' }),
    { type: 'event', url: '/login' },
  );
});

test('drops blocked and internal owner paths', () => {
  for (const path of ['/owner-zone', '/owner-zone/articles', '/admin/login', '/dev', '/_o/x', '/__404']) {
    assert.equal(sanitizeAnalyticsEvent({ type: 'pageview', url: `https://lostdocs.org${path}` }), null);
    assert.equal(sanitizeAnalyticsEvent({ type: 'pageview', url: path }), null);
  }
});

test('drops malformed URLs instead of throwing', () => {
  assert.equal(sanitizeAnalyticsEvent({ type: 'pageview', url: 'http://[::1' }), null);
});
