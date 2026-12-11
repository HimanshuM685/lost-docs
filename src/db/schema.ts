import { sql, type SQL } from 'drizzle-orm';
import { boolean, customType, index, integer, pgEnum, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

const tsvector = customType<{ data: string }>({ dataType: () => 'tsvector' });

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  totpSecret: text('totp_secret'), // AES-GCM encrypted, see lib/crypto.ts
  totpEnabled: boolean('totp_enabled').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(), // sha256 of the cookie token
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  ip: text('ip'),
  userAgent: text('user_agent'),
});

export const topics = pgTable('topics', {
  slug: text('slug').primaryKey(),
  name: text('name').notNull(),
  sort: integer('sort').notNull().default(0),
});

export const status = pgEnum('article_status', ['draft', 'published']);

export const articles = pgTable('articles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  bodyMd: text('body_md').notNull().default(''),
  topicSlug: text('topic_slug').notNull().references(() => topics.slug),
  authorId: integer('author_id').notNull().references(() => users.id),
  status: status('status').notNull().default('draft'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  heroUrl: text('hero_url'),
  heroAlt: text('hero_alt').notNull().default(''),
  search: tsvector('search').generatedAlwaysAs((): SQL => sql`setweight(to_tsvector('english', title), 'A') || setweight(to_tsvector('english', summary), 'B') || to_tsvector('english', body_md)`),
}, (t) => [
  index('articles_status_pub_idx').on(t.status, t.publishedAt.desc()),
  index('articles_topic_pub_idx').on(t.topicSlug, t.publishedAt.desc()),
  index('articles_search_idx').using('gin', t.search),
]);

export const auditLog = pgTable('audit_log', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  action: text('action').notNull(),
  target: text('target'),
  ip: text('ip'),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('audit_at_idx').on(t.at.desc())]);
