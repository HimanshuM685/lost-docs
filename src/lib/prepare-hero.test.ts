import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import sharp from 'sharp';

// images.ts imports the DB client at module load; give it a dummy URL (never queried: deps are stubbed).
process.env.DATABASE_URL ||= 'postgres://u:p@localhost/db';
const { prepareHero, MAX_STORE_BYTES } = await import('./images');

const png = await sharp({ create: { width: 200, height: 100, channels: 3, background: '#0a7' } }).png().toBuffer();
const file = new File([new Uint8Array(png)], 'a.png', { type: 'image/png' });
const mk = (over: Partial<{ stored: number; can: boolean; put: () => Promise<string> }> = {}) => {
  const calls = { put: 0, record: 0 };
  return {
    calls,
    deps: {
      storedBytes: async () => over.stored ?? 0,
      canUse: async () => over.can ?? true,
      recordUse: async () => { calls.record++; },
      put: async () => { calls.put++; return over.put ? over.put() : 'https://x.public.blob.vercel-storage.com/hero/a.webp'; },
    },
  };
};

test('stores, records budget once, returns dimensions', async () => {
  const m = mk();
  const r = await prepareHero(file, { userId: 'u' }, m.deps);
  assert.ok(r.hero && r.hero.heroW === 200 && r.hero.heroH === 100);
  assert.deepEqual([m.calls.put, m.calls.record], [1, 1]);
});

test('same hash is a no-op before any limit or put', async () => {
  const m = mk({ can: false });
  const hash = createHash('sha256').update(png).digest('hex');
  assert.deepEqual(await prepareHero(file, { userId: 'u', prev: { url: 'https://x', hash } }, m.deps), {});
  assert.equal(m.calls.put, 0);
});

test('limit, quota and bad file skip the image without spending budget', async () => {
  let m = mk({ can: false });
  assert.equal((await prepareHero(file, { userId: 'u' }, m.deps)).note, 'img-limit');
  m = mk({ stored: MAX_STORE_BYTES });
  assert.equal((await prepareHero(file, { userId: 'u' }, m.deps)).note, 'img-paused');
  m = mk();
  const junk = new File([new Uint8Array(Buffer.from('nope'))], 'a.png');
  assert.equal((await prepareHero(junk, { userId: 'u' }, m.deps)).note, 'img-format');
  assert.equal(m.calls.record + m.calls.put, 0);
});

test('put failure is reported, not thrown', async () => {
  const m = mk({ put: async () => { throw new Error('boom'); } });
  assert.equal((await prepareHero(file, { userId: 'u' }, m.deps)).note, 'img-failed');
});
