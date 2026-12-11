// Seeds topics, then imports scripts/seed-articles/*.md (one-off) attributed to the first admin.
import { readdirSync, readFileSync } from 'node:fs';
import matter from 'gray-matter';
import { db, articles, topics, users } from '../src/db/client';

const names = ['Cloud', 'DevOps', 'Web3', 'Agents'];
await db.insert(topics).values(names.map((name, sort) => ({ slug: name.toLowerCase(), name, sort }))).onConflictDoNothing();

const [admin] = await db.select().from(users).limit(1);
if (!admin) { console.log('Topics seeded. Run `npm run admin` first to import articles.'); process.exit(0); }

for (const f of readdirSync('scripts/seed-articles')) {
  const { data, content } = matter(readFileSync(`scripts/seed-articles/${f}`, 'utf8'));
  const published = !data.draft;
  await db.insert(articles).values({
    slug: f.replace(/\.md$/, ''), title: data.title, summary: data.summary, bodyMd: content.trim(),
    topicSlug: String(data.topic).toLowerCase(), authorId: admin.id,
    status: published ? 'published' : 'draft', publishedAt: published ? new Date(data.date) : null,
  }).onConflictDoNothing();
  console.log('imported', f);
}
