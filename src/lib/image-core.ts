import sharp from 'sharp';

const ALLOWED = new Set(['png', 'jpeg', 'webp']);

/** Decode by content (not the client's MIME), shrink to <=1600px, WebP, no metadata. */
export async function encodeHero(input: Buffer) {
  const opts = { limitInputPixels: 40_000_000 };
  const meta = await sharp(input, opts).metadata();
  if (!meta.format || !ALLOWED.has(meta.format)) throw new Error('format');
  return sharp(input, opts).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer({ resolveWithObject: true });
}

export const isOurBlob = (url: string | null | undefined): url is string =>
  !!url && /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//.test(url);
