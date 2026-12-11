/** The four fixed topics. Used by chrome, forms and pages so none of them need the DB to know a topic exists. The `topics` table mirrors this list (migration 0002) for the articles foreign key. */
export const TOPICS = [
  { slug: 'cloud', name: 'Cloud', sort: 0, blurb: 'Infrastructure on AWS, Google Cloud and the platforms in between: what the console really does and what the docs skip.' },
  { slug: 'devops', name: 'DevOps', sort: 1, blurb: 'Deploys, pipelines and hosting, plus the small operational details that decide whether a release works.' },
  { slug: 'web3', name: 'Web3', sort: 2, blurb: 'Wallets, payments and on-chain systems, written from transactions that were actually sent.' },
  { slug: 'agents', name: 'Agents', sort: 3, blurb: 'AI agents, tool calls and the protocols around them, tested against real services.' },
] as const;

export type Topic = (typeof TOPICS)[number];
export const getTopic = (slug: string): Topic | undefined => TOPICS.find((t) => t.slug === slug);
