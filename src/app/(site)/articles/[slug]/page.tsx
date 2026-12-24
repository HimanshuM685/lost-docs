import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArticleRow } from '@/components/ArticleRow';
import { AuthorAvatar } from '@/components/author-avatar';
import { AdSlot } from '@/components/ads';
import { CopyButtons } from '@/components/copy-buttons';
import { EngagementPanel } from '@/components/engagement';
import { authorOf, fmtDate, getBySlug, getPublished, minutes, related } from '@/lib/articles';
import { jsonLd } from '@/lib/json-ld';
import { renderMarkdown } from '@/lib/markdown';
import { SITE } from '@/lib/site';

export const revalidate = 3600;
/** Without this export Next renders the route on every request and ignores `revalidate`. Older articles are cached on first visit. */
export const generateStaticParams = async () => (await getPublished(50)).map((a) => ({ slug: a.slug }));
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const a = await getBySlug((await params).slug);
  if (!a) return {};
  const img = `/og/${a.slug}`; // PNG from next/og: scrapers handle it, unlike WebP
  return {
    title: a.title, description: a.summary, alternates: { canonical: `/articles/${a.slug}` },
    openGraph: { type: 'article', title: a.title, description: a.summary, images: [img], publishedTime: a.publishedAt?.toISOString() },
    twitter: { card: 'summary_large_image', images: [img] },
  };
}

export default async function ArticlePage({ params }: P) {
  const a = await getBySlug((await params).slug);
  if (!a) notFound();
  const [{ html, headings }, more, guest] = await Promise.all([renderMarkdown(a.bodyMd, { trusted: a.isOwnerPost }), related(a), authorOf(a)]);
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.summary, datePublished: a.publishedAt?.toISOString(), dateModified: a.updatedAt.toISOString(), author: { '@type': 'Person', name: guest?.name ?? SITE.author.name } };
  const toc = headings.map((h) => <li key={h.id}><a href={`#${h.id}`}>{h.text}</a></li>);
  return (
    <>
      <div className="progress" aria-hidden="true" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <header className="article-head">
        <Link className="tag" href={`/topics/${a.topicSlug}`}>{a.topicSlug}</Link>
        <h1>{a.title}</h1>
        <p className="summary">{a.summary}</p>
        <div className="byline"><AuthorAvatar name={guest?.name ?? SITE.author.name} image={guest?.image ?? null} /><span><b>{guest ? (guest.username ? <Link href={`/u/${guest.username}`}>{guest.name}</Link> : guest.name) : SITE.author.name}</b>{guest ? ' (guest author)' : ''}<br />{fmtDate(a.publishedAt)}, {minutes(a.bodyMd)} min read</span></div>
      </header>
      {a.heroUrl && <figure className="lead-img"><Image src={a.heroUrl} alt={a.heroAlt} width={a.heroW ?? 1600} height={a.heroH ?? 900} sizes="(max-width: 1240px) 100vw, 1208px" preload fetchPriority="high" /></figure>}
      <div className="layout">
        <article className="prose">
          {toc.length > 0 && <details className="toc-mobile"><summary>Contents</summary><ol>{toc}</ol></details>}
          <div dangerouslySetInnerHTML={{ __html: html }} />
          <AdSlot id="end" />
          {guest ? <div className="author"><AuthorAvatar name={guest.name} image={guest.image} size="md" /><div><b>{guest.username ? <Link href={`/u/${guest.username}`}>{guest.name}</Link> : guest.name}</b><br />Guest author. Reviewed and approved before publishing.</div></div> : <div className="author"><div><b>{SITE.author.name}</b><br />{SITE.author.bio} <a href={SITE.author.url}>himanshum.com</a></div></div>}
          <EngagementPanel articleId={a.id} />
        </article>
        {toc.length > 0 && <nav className="toc" aria-label="Contents"><b>Contents</b><ol>{toc}</ol></nav>}
      </div>
      {more.length > 0 && <><div className="section-title">Related</div>{more.map((r) => <ArticleRow key={r.id} a={r} />)}</>}
      <CopyButtons />
    </>
  );
}
