import { Reveal } from '@/components/motion';
import { Popular, PromiseStrip, River, Story, TopicSection, WriteBand } from '@/components/stories';
import { getPopular, getPublished } from '@/lib/articles';
import { buildHome } from '@/lib/home';
import { SITE } from '@/lib/site';

export const revalidate = 3600;

export default async function Home() {
  const [all, popular] = await Promise.all([getPublished(60), getPopular(5)]);
  const h = buildHome(all);
  if (!h.lead) return (<><h1 className="page-title">{SITE.name}</h1><p>{SITE.tagline} First articles coming soon.</p><WriteBand /></>);
  const showPopular = popular.length >= 3;
  return (
    <>
      <section className={`hero${h.secondary.length ? '' : ' hero-solo'}`} aria-label="Top stories">
        <Story a={h.lead} size="lead" />
        {h.secondary.length > 0 && <div className="hero-stack">{h.secondary.map((a) => <Story key={a.id} a={a} size="secondary" />)}</div>}
      </section>
      {(h.latest.length > 0 || showPopular) && (
        <div className={`stream${h.latest.length && showPopular ? '' : ' hero-solo'}`}>
          {h.latest.length > 0 && <River items={h.latest} />}
          {showPopular && <Popular items={popular} />}
        </div>
      )}
      <PromiseStrip />
      {h.topics.length > 0 && <div className="topic-grid">{h.topics.map((t) => <Reveal key={t.slug}><TopicSection t={t} /></Reveal>)}</div>}
      <Reveal><WriteBand /></Reveal>
    </>
  );
}
