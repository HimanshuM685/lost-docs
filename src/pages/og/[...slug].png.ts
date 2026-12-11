import { readFileSync } from 'node:fs';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { getPublished } from '../../lib/articles';
import { SITE } from '../../lib/site';

const font = (f: string) => readFileSync(`node_modules/@fontsource/${f}`);
const fonts = [
  { name: 'Bodoni', data: font('bodoni-moda/files/bodoni-moda-latin-900-normal.woff'), weight: 900 as const },
  { name: 'Mono', data: font('space-mono/files/space-mono-latin-400-normal.woff'), weight: 400 as const },
];

export async function getStaticPaths() {
  const all = await getPublished();
  return [
    { params: { slug: 'default' }, props: { title: SITE.name, topic: SITE.tagline } },
    ...all.map((a) => ({ params: { slug: a.id }, props: { title: a.data.title, topic: a.data.topic } })),
  ];
}

export async function GET({ props }: { props: { title: string; topic: string } }) {
  const el = (type: string, style: object, children: unknown) => ({ type, props: { style, children } });
  const tree = el('div', { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', background: '#007575', color: '#F4F1EA', padding: 64 }, [
    el('div', { fontFamily: 'Mono', fontSize: 28 }, props.topic.toUpperCase()),
    el('div', { fontFamily: 'Bodoni', fontWeight: 900, fontSize: 68, lineHeight: 1.1 }, props.title),
    el('div', { fontFamily: 'Mono', fontSize: 28 }, `${SITE.name} · articles.007575.xyz`),
  ]);
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts });
  const png = new Resvg(svg).render().asPng();
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
}
