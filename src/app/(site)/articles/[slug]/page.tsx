import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArticleRow } from '@/components/ArticleRow';
import { AdSlot } from '@/components/ads';
import { CopyButtons } from '@/components/copy-buttons';
import { fmtDate, getBySlug, minutes, related } from '@/lib/articles';
import { renderMarkdown } from '@/lib/markdown';
import { SITE } from '@/lib/site';

export const revalidate = 3600;
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const a = await getBySlug((await params).slug);
  if (!a) return {};
  const img = a.heroUrl ?? `/og/${a.slug}`;
  return {
    title: a.title, description: a.summary, alternates: { canonical: `/articles/${a.slug}` },
    openGraph: { type: 'article', title: a.title, description: a.summary, images: [img], publishedTime: a.publishedAt?.toISOString() },
    twitter: { card: 'summary_large_image', images: [img] },
  };
}

export default async function ArticlePage({ params }: P) {
  const a = await getBySlug((await params).slug);
  if (!a) notFound();
  const [{ html, headings }, more] = await Promise.all([renderMarkdown(a.bodyMd), related(a)]);
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.summary, datePublished: a.publishedAt?.toISOString(), dateModified: a.updatedAt.toISOString(), author: { '@type': 'Person', name: SITE.author.name } };
  const toc = headings.map((h) => <li key={h.id}><a href={`#${h.id}`}>{h.text}</a></li>);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <header className="article-head">
        <Link className="tag" href={`/topics/${a.topicSlug}`}>{a.topicSlug}</Link>
        <h1>{a.title}</h1>
        <p className="summary">{a.summary}</p>
        <span className="meta">{SITE.author.name} · {fmtDate(a.publishedAt)} · {minutes(a.bodyMd)} min read</span>
      </header>
      {a.heroUrl && <figure className="lead-img">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={a.heroUrl} alt={a.heroAlt} /></figure>}
      <div className="layout">
        <article className="prose">
          {toc.length > 0 && <details className="toc-mobile"><summary>Contents</summary><ol>{toc}</ol></details>}
          <div dangerouslySetInnerHTML={{ __html: html }} />
          <AdSlot id="end" />
          <div className="author"><div><b>{SITE.author.name}</b><br />{SITE.author.bio} <a href={SITE.author.url}>himanshum.com</a></div></div>
        </article>
        {toc.length > 0 && <nav className="toc" aria-label="Contents"><b>Contents</b><ol>{toc}</ol></nav>}
      </div>
      {more.length > 0 && <><div className="section-title">Related</div>{more.map((r) => <ArticleRow key={r.id} a={r} />)}</>}
      <CopyButtons />
    </>
  );
}
