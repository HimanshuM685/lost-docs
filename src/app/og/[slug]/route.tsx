import { ImageResponse } from 'next/og';
import { getBySlug } from '@/lib/articles';
import { SITE } from '@/lib/site';

export const revalidate = 86400;
export const generateStaticParams = () => []; // nothing at build time, cached on first visit

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = slug === 'default' ? null : await getBySlug(slug);
  const title = a?.title ?? SITE.name;
  const kicker = (a?.topicSlug ?? SITE.tagline).toUpperCase();
  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', background: '#007575', color: '#F4F1EA', padding: 64 }}>
        <div style={{ fontSize: 28 }}>{kicker}</div>
        <div style={{ fontSize: 68, fontWeight: 900, lineHeight: 1.1 }}>{title}</div>
        <div style={{ fontSize: 28 }}>{`${SITE.name} · ${new URL(SITE.url).host}`}</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
