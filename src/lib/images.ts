import { createHash } from 'node:crypto';
import { del, put } from '@vercel/blob';
import { sql } from 'drizzle-orm';
import sharp from 'sharp';
import { articles, db } from '@/db/client';
import { allow } from './ratelimit';

export const MAX_INPUT = 4_000_000;
export const MAX_STORE_BYTES = 800_000_000; // stay under Hobby's 1 GB
const GLOBAL_PER_DAY = 100;
const USER_PER_DAY = 3;
const ALLOWED = new Set(['png', 'jpeg', 'webp']);

/** Decode by content (not the client's MIME), shrink to <=1600px, WebP, no metadata. */
export async function encodeHero(input: Buffer) {
  const meta = await sharp(input, { limitInputPixels: 40_000_000 }).metadata();
  if (!meta.format || !ALLOWED.has(meta.format)) throw new Error('format');
  return sharp(input, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer({ resolveWithObject: true });
}

export const isOurBlob = (url: string | null | undefined): url is string => !!url && /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//.test(url);
export const removeBlob = async (url: string | null | undefined) => { if (isOurBlob(url)) await del(url).catch(() => {}); };

export type Hero = { url: string; bytes: number; hash: string } | { unchanged: true } | { error: string };

/**
 * Re-encodes and uploads a hero image. Returns {unchanged} when the same file was already stored,
 * and deletes the previous blob after a successful replace.
 */
export async function storeHero(file: File, o: { userId: string; prev?: { url: string | null; hash: string | null } }): Promise<Hero> {
  if (file.size > MAX_INPUT) return { error: 'Image must be under 4 MB.' };
  const raw = Buffer.from(await file.arrayBuffer());
  const hash = createHash('sha256').update(raw).digest('hex');
  if (o.prev?.hash === hash && o.prev.url) return { unchanged: true };

  let out;
  try { out = await encodeHero(raw); } catch { return { error: 'Use a PNG, JPEG or WebP image.' }; }

  const [{ total }] = await db.select({ total: sql<number>`coalesce(sum(${articles.heroBytes}), 0)::bigint` }).from(articles);
  if (Number(total) + out.data.length > MAX_STORE_BYTES) return { error: 'Image uploads are paused for now. Submit without an image.' };
  if (!(await allow('global', 'blob_put', GLOBAL_PER_DAY, 86400))) return { error: 'Image uploads are paused for today. Submit without an image.' };
  if (!(await allow(o.userId, 'blob_put', USER_PER_DAY, 86400))) return { error: 'Image upload limit reached for today.' };

  const res = await put(`hero/${hash.slice(0, 16)}.webp`, out.data, {
    access: 'public', addRandomSuffix: true, contentType: 'image/webp', cacheControlMaxAge: 31536000,
  });
  await removeBlob(o.prev?.url);
  return { url: res.url, bytes: out.data.length, hash };
}
