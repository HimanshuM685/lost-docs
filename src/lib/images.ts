import { createHash } from 'node:crypto';
import { del, put } from '@vercel/blob';
import { sql } from 'drizzle-orm';
import { articles, db } from '@/db/client';
import { encodeHero, isOurBlob } from './image-core';
import { canUse, recordUse, type Limit } from './ratelimit';

// Policy: the hero image is the ONLY thing we store in Blob. Images inside articles are links to a host the author
// controls (see /write-for-us and rehypeImages in markdown.ts). Do not add body-image uploads here.
export const MAX_INPUT = 3_500_000; // Vercel Functions cap request bodies at 4.5 MB (form text shares it)
export const MAX_STORE_BYTES = 800_000_000; // stay under Hobby's 1 GB
export const GLOBAL_PER_DAY = 100;
export const USER_PER_DAY = 3;

export type HeroFields = { heroUrl: string; heroBytes: number; heroHash: string; heroW: number; heroH: number };
export type PrevHero = { url: string | null; hash: string | null };

export async function storedBytes() {
  const [r] = await db.select({ total: sql<number>`coalesce(sum(${articles.heroBytes}), 0)::bigint` }).from(articles);
  return Number(r.total);
}

export async function removeBlob(url: string | null | undefined) {
  if (!isOurBlob(url)) return;
  try { await del(url); } catch (e) { console.error('blob delete failed (counts toward storage until removed):', url, e); }
}

const real = {
  storedBytes, canUse, recordUse,
  put: async (path: string, data: Buffer) => (await put(path, data, { access: 'public', addRandomSuffix: true, contentType: 'image/webp', cacheControlMaxAge: 31536000 })).url,
};

/**
 * Validates, shrinks and uploads a hero image. Never throws and never deletes anything:
 * the caller deletes the old blob only AFTER its DB write succeeds (and the new one if the write fails).
 * Returns {} when nothing changed, {hero} when stored, {note} (a NOTES code) when the image was skipped.
 */
export async function prepareHero(
  file: File,
  o: { userId: string; owner?: boolean; prev?: PrevHero },
  deps = real,
): Promise<{ hero?: HeroFields; note?: string }> {
  if (file.size > MAX_INPUT) return { note: 'img-big' };
  const raw = Buffer.from(await file.arrayBuffer());
  const hash = createHash('sha256').update(raw).digest('hex');
  if (o.prev?.url && o.prev.hash === hash) return {};

  // Cheap checks first, before any CPU-heavy decode. Owner skips the per-day caps, not the storage cap.
  const limits: Limit[] = o.owner ? [] : [
    { subject: o.userId, key: 'blob_put', max: USER_PER_DAY, windowSec: 86400 },
    { subject: 'global', key: 'blob_put', max: GLOBAL_PER_DAY, windowSec: 86400 },
  ];
  if (!(await deps.canUse(limits))) return { note: 'img-limit' };

  let out;
  try { out = await encodeHero(raw); } catch { return { note: 'img-format' }; }

  if ((await deps.storedBytes()) + out.data.length > MAX_STORE_BYTES) return { note: 'img-paused' };

  await deps.recordUse(limits); // only now: bad files and refused uploads never spend budget
  try {
    const url = await deps.put(`hero/${hash.slice(0, 16)}.webp`, out.data);
    return { hero: { heroUrl: url, heroBytes: out.data.length, heroHash: hash, heroW: out.info.width, heroH: out.info.height } };
  } catch (e) {
    console.error('blob put failed', e);
    return { note: 'img-failed' };
  }
}
