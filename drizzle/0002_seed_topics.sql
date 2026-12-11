-- The four fixed topics (mirrors src/lib/topics.ts). Safe to run repeatedly.
INSERT INTO "topics" ("slug", "name", "sort") VALUES
  ('cloud', 'Cloud', 0),
  ('devops', 'DevOps', 1),
  ('web3', 'Web3', 2),
  ('agents', 'Agents', 3)
ON CONFLICT ("slug") DO NOTHING;
