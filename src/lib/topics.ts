/** The fixed topics. Used by chrome, forms and pages so none of them need the DB to know a topic exists. The `topics` table only exists for the articles foreign key; its rows come from migrations 0002 and 0004 and `topics.test.ts` fails if they drift from this list. */
export const TOPICS = [
  { slug: 'cloud', name: 'Cloud', sort: 0, featured: true, blurb: 'Infrastructure on AWS, Google Cloud and the platforms in between: what the console really does and what the docs skip.' },
  { slug: 'devops', name: 'DevOps', sort: 1, featured: true, blurb: 'Deploys, pipelines and hosting, plus the small operational details that decide whether a release works.' },
  { slug: 'web3', name: 'Web3', sort: 2, featured: true, blurb: 'Wallets, payments and on-chain systems, written from transactions that were actually sent.' },
  { slug: 'agents', name: 'Agents', sort: 3, featured: true, blurb: 'AI agents, tool calls and the protocols around them, tested against real services.' },
  { slug: 'security', name: 'Security', sort: 4, featured: false, blurb: 'Threat models, hardening and post-mortems: what was exposed, how it was found and what closed the hole.' },
  { slug: 'backend', name: 'Backend', sort: 5, featured: false, blurb: 'APIs, databases and server-side design, with the schemas, queries and trade-offs that were really shipped.' },
  { slug: 'frontend', name: 'Frontend', sort: 6, featured: false, blurb: 'Browsers, rendering and interface engineering, written from builds that were actually profiled and fixed.' },
  { slug: 'systems', name: 'Systems', sort: 7, featured: false, blurb: 'Compilers, runtimes, operating systems and other low-level work, explained from the inside.' },
  { slug: 'data', name: 'Data', sort: 8, featured: false, blurb: 'Pipelines, storage and analysis: how data was moved, shaped and trusted, with the queries to prove it.' },
  { slug: 'tooling', name: 'Tooling', sort: 9, featured: false, blurb: 'CLIs, editors and developer workflows that save time, and the scripts behind them.' },
  { slug: 'stories', name: 'Stories', sort: 10, featured: true, blurb: 'Personal stories with a real build behind them. The tech layer can be thin, but there has to be some: code, commands or a design.' },
] as const;

export type Topic = (typeof TOPICS)[number];
export const getTopic = (slug: string): Topic | undefined => TOPICS.find((t) => t.slug === slug);
/** Topics shown in the header and mobile nav; the footer and topic pages list all of them. */
export const FEATURED = TOPICS.filter((t) => t.featured);
