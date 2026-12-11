import type { Card } from './articles';
import { TOPICS } from './topics';

export type TopicBlock = { slug: string; name: string; featured: Card; rest: Card[] };
export type Home = { lead: Card | null; secondary: Card[]; latest: Card[]; topics: TopicBlock[] };

/** Input: published articles, newest first. Pure, no I/O. Topic blocks skip stories already shown in the hero. */
export function buildHome(articles: Card[]): Home {
  const [lead = null, ...rest] = articles;
  const secondary = rest.slice(0, 2);
  const latest = rest.slice(2, 10);
  const used = new Set([lead, ...secondary].filter(Boolean).map((a) => a!.id));
  const topics: TopicBlock[] = [];
  for (const t of TOPICS) {
    const items = articles.filter((a) => a.topicSlug === t.slug && !used.has(a.id));
    if (items.length) topics.push({ slug: t.slug, name: t.name, featured: items[0], rest: items.slice(1, 4) });
  }
  return { lead, secondary, latest, topics };
}
