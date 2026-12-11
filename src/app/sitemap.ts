import type { MetadataRoute } from 'next';
import { getPublished, getTopics } from '@/lib/articles';
import { SITE } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [arts, topics] = await Promise.all([getPublished(1000), getTopics()]);
  return [
    ...['', '/about', '/contact', '/privacy'].map((p) => ({ url: SITE.url + p })),
    ...topics.map((t) => ({ url: `${SITE.url}/topics/${t.slug}` })),
    ...arts.map((a) => ({ url: `${SITE.url}/articles/${a.slug}`, lastModified: a.publishedAt ?? undefined })),
  ];
}
