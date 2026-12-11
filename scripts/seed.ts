// Seeds topics, then imports scripts/seed-articles/*.md (one-off) attributed to the first admin.
import { readdirSync, readFileSync } from 'node:fs';
import matter from 'gray-matter';
import { db, articles, topics } from '../src/db/client';

const names = ['Cloud', 'DevOps', 'Web3', 'Agents'];
await db.insert(topics).values(names.map((name, sort) => ({ slug: name.toLowerCase(), name, sort }))).onConflictDoNothing();

// Owner id is only known after first Google sign-in; imported articles use a placeholder and are claimed by is_owner_post.
const owner = process.env.OWNER_USER_ID ?? 'owner-pending';

for (const f of readdirSync('scripts/seed-articles')) {
  const { data, content } = matter(readFileSync(`scripts/seed-articles/${f}`, 'utf8'));
  const published = !data.draft;
  await db.insert(articles).values({
    slug: f.replace(/\.md$/, ''), title: data.title, summary: data.summary, bodyMd: content.trim(),
    topicSlug: String(data.topic).toLowerCase(), authorId: owner, isOwnerPost: true,
    status: published ? 'published' : 'draft', publishedAt: published ? new Date(data.date) : null,
  }).onConflictDoNothing();
  console.log('imported', f);
}
