import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import rehypeAd from './src/lib/rehype-ad.mjs';

export default defineConfig({
  site: 'https://articles.007575.xyz',
  integrations: [sitemap({ filter: (p) => !p.includes('/404') })],
  markdown: { rehypePlugins: [rehypeAd], shikiConfig: { theme: 'github-light' } },
});
