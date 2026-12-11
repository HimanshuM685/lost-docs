import assert from 'node:assert/strict';
import { test } from 'node:test';
import sharp from 'sharp';
import { encodeHero, isOurBlob } from './image-core';

async function photo() {
  const noise = Buffer.alloc(3000 * 2000 * 3);
  for (let i = 0; i < noise.length; i++) { const px = i / 3; noise[i] = ((px % 3000) / 12 + Math.floor(px / 3000) / 10 + (i % 3) * 40 + ((i * 7919) % 5)) % 256; }
  return sharp(noise, { raw: { width: 3000, height: 2000, channels: 3 } }).withMetadata({ exif: { IFD0: { Copyright: 'secret' } } }).png().toBuffer();
}

test('large photo becomes small webp <=1600px, metadata stripped', async () => {
  const png = await photo();
  const { data, info } = await encodeHero(png);
  assert.equal(info.format, 'webp');
  assert.ok(info.width <= 1600);
  assert.ok(data.length < 300_000 && data.length < png.length / 3, `${data.length} vs ${png.length}`);
  assert.equal((await sharp(data).metadata()).exif, undefined);
});

test('gif and junk rejected', async () => {
  const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#fff' } }).gif().toBuffer();
  await assert.rejects(encodeHero(gif));
  await assert.rejects(encodeHero(Buffer.from('<svg onload=alert(1)>')));
});

test('only our blob host is deletable', () => {
  assert.ok(isOurBlob('https://abc123.public.blob.vercel-storage.com/hero/x.webp'));
  assert.ok(!isOurBlob('https://evil.com/https://abc.public.blob.vercel-storage.com/x'));
  assert.ok(!isOurBlob(null));
});
