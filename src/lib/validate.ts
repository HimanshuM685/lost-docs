import { z } from 'zod';

export const slugRe = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const articleInput = z.object({
  title: z.string().trim().min(3).max(140),
  summary: z.string().trim().min(10).max(240),
  topic: z.string().trim().min(1).max(30),
  body: z.string().max(60_000),
  heroAlt: z.string().trim().max(200).default(''),
});
export const commentInput = z.string().trim().min(1).max(2000);

export const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'article';
export const suffix = () => Math.random().toString(36).slice(2, 7);

export const IMG_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
export const MAX_IMG = 4_000_000;
