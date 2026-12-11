import rss from '@astrojs/rss';
import { getPublished } from '../lib/articles';
import { SITE } from '../lib/site';

export async function GET(context) {
  const all = await getPublished();
  return rss({
    title: SITE.name,
    description: SITE.tagline,
    site: context.site,
    items: all.map((a) => ({ title: a.data.title, description: a.data.summary, pubDate: a.data.date, link: `/articles/${a.id}/` })),
  });
}
