/** The four fixed topics. Used by the site chrome so pages like /_not-found never need the DB. Keep in sync with the `topics` table seed. */
export const TOPICS = [
  { slug: 'cloud', name: 'Cloud', sort: 0 },
  { slug: 'devops', name: 'DevOps', sort: 1 },
  { slug: 'web3', name: 'Web3', sort: 2 },
  { slug: 'agents', name: 'Agents', sort: 3 },
] as const;
