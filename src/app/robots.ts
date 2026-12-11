import type { MetadataRoute } from 'next';
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/search'] }, sitemap: 'https://articles.007575.xyz/sitemap.xml' };
}
