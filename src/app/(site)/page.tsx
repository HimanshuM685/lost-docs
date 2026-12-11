import { LatestFeed, PromiseStrip, Story, TopicSection, WriteBand } from '@/components/stories';
import { getPublished } from '@/lib/articles';
import { buildHome } from '@/lib/home';
import { SITE } from '@/lib/site';

export const revalidate = 3600;

export default async function Home() {
  const h = buildHome(await getPublished(60));
  if (!h.lead) return (<><h1 className="page-title">{SITE.name}</h1><p>{SITE.tagline} First articles coming soon.</p><WriteBand /></>);
  return (
    <>
      <section className={`hero${h.latest.length ? '' : ' hero-solo'}`} aria-label="Top stories">
        <div className="hero-main">
          <Story a={h.lead} size="lead" />
          {h.secondary.length > 0 && <div className="hero-secondary">{h.secondary.map((a) => <Story key={a.id} a={a} size="secondary" />)}</div>}
        </div>
        {h.latest.length > 0 && <LatestFeed items={h.latest} />}
      </section>
      <PromiseStrip />
      {h.topics.length > 0 && <div className="topic-grid">{h.topics.map((t) => <TopicSection key={t.slug} t={t} />)}</div>}
      <WriteBand />
    </>
  );
}
