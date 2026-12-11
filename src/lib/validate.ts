import { z } from 'zod';

export const articleInput = z.object({
  title: z.string().trim().min(3).max(140),
  summary: z.string().trim().min(10).max(240),
  topic: z.string().trim().min(1).max(30),
  body: z.string().max(60_000),
  heroAlt: z.string().trim().max(200).default(''),
});
export const commentInput = z.string().trim().min(1).max(2000);

