import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

export const TOPICS = ['Cloud', 'DevOps', 'Web3', 'Agents'] as const;

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    topic: z.enum(TOPICS),
    date: z.coerce.date(),
    heroImage: z.string().optional(),
    heroAlt: z.string().default(''),
    draft: z.boolean().default(false),
  }),
});

export const collections = { articles };
