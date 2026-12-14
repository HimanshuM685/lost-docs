import type { MetadataRoute } from 'next';
import { getPublished } from '@/lib/articles';
import { TOPICS } from '@/lib/topics';
import { SITE } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const arts = await getPublished(1000);
  return [
    ...['', '/about', '/write-for-us', '/contact', '/privacy', '/cookies'].map((p) => ({ url: SITE.url + p })),
    ...TOPICS.map((t) => ({ url: `${SITE.url}/topics/${t.slug}` })),
    ...arts.map((a) => ({ url: `${SITE.url}/articles/${a.slug}`, lastModified: a.publishedAt ?? undefined })),
  ];
}
