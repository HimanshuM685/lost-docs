import Link from 'next/link';
import { ArticleRow } from '@/components/ArticleRow';
import { fmtDate, getPublished } from '@/lib/articles';

export const revalidate = 3600;

export default async function Home() {
  const [lead, ...rest] = await getPublished();
  if (!lead) return <p>No articles yet.</p>;
  const side = rest.slice(0, 3);
  const latest = rest.slice(3);
  return (
    <>
      <section className="stories">
        <div className="lead">
          <Link className="tag" href={`/topics/${lead.topicSlug}`}>{lead.topicSlug}</Link>
          <h1><Link href={`/articles/${lead.slug}`}>{lead.title}</Link></h1>
          <p>{lead.summary}</p>
          <span className="meta">{fmtDate(lead.publishedAt)}</span>
          {lead.heroUrl && /* eslint-disable-next-line @next/next/no-img-element */ <img src={lead.heroUrl} alt={lead.heroAlt} width={lead.heroW ?? 1600} height={lead.heroH ?? 900} decoding="async" fetchPriority="high" />}
        </div>
        <div className="side">
          {side.map((s) => (
            <div key={s.id}>
              <Link className="tag" href={`/topics/${s.topicSlug}`}>{s.topicSlug}</Link>
              <h3><Link href={`/articles/${s.slug}`}>{s.title}</Link></h3>
              <span className="meta">{fmtDate(s.publishedAt)}</span>
            </div>
          ))}
        </div>
      </section>
      {latest.length > 0 && <><div className="section-title">Latest</div>{latest.map((a) => <ArticleRow key={a.id} a={a} />)}</>}
    </>
  );
}
