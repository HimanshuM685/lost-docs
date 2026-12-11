import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickIp } from './ip';
import { lookup } from './notes';
import { flat } from './params';

test('flat takes the first of a repeated param', () => {
  assert.deepEqual(flat({ q: ['a', 'b'], page: '2', x: undefined }), { q: 'a', page: '2', x: undefined });
});

test('lookup ignores prototype keys and unknown codes', () => {
  const m = { ok: 'fine' };
  assert.equal(lookup(m, 'ok'), 'fine');
  for (const k of ['__proto__', 'constructor', 'toString', 'nope', '', undefined]) assert.equal(lookup(m, k), undefined);
});

test('pickIp trusts platform header on Vercel, last hop elsewhere, never x-real-ip', () => {
  const h = (o: Record<string, string>) => ({ get: (k: string) => o[k] ?? null });
  assert.equal(pickIp(h({ 'x-vercel-forwarded-for': '1.1.1.1', 'x-forwarded-for': '9.9.9.9, 2.2.2.2' }), true), '1.1.1.1');
  assert.equal(pickIp(h({ 'x-forwarded-for': '9.9.9.9, 2.2.2.2' }), false), '2.2.2.2');
  assert.equal(pickIp(h({ 'x-vercel-forwarded-for': '1.1.1.1', 'x-forwarded-for': '2.2.2.2' }), false), '2.2.2.2');
  assert.equal(pickIp(h({ 'x-real-ip': '6.6.6.6' }), false), null);
  assert.equal(pickIp(h({}), true), null);
});
