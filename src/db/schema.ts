import { sql, type SQL } from 'drizzle-orm';
import { check, jsonb, customType, index, uniqueIndex, integer, pgEnum, pgTable, primaryKey, serial, smallint, text, timestamp, boolean, type AnyPgColumn } from 'drizzle-orm/pg-core';

const tsvector = customType<{ data: string }>({ dataType: () => 'tsvector' });
const now = () => timestamp({ withTimezone: true }).notNull().defaultNow();

// user ids below are neon_auth user ids (text). Identity itself lives in Neon Auth.
export const profiles = pgTable('profiles', {
  userId: text('user_id').primaryKey(),
  name: text('name').notNull(),
  displayName: text('display_name'), // chosen by the user; shown instead of the Google name
  username: text('username'), // lowercase handle in /u/<username>; null until the user picks one
  usernameChangedAt: timestamp('username_changed_at', { withTimezone: true }), // 30-day lock, cleared when the owner resets a username
  deleteAfter: timestamp('delete_after', { withTimezone: true }), // set when the user asks to delete their account; restorable until then, purged by the owner's cleanup after
  email: text('email'), // owner-only: lets the owner contact authors manually; never shown publicly
  image: text('image'),
  nameChangedAt: timestamp('name_changed_at', { withTimezone: true }), // last time the user (or the owner) changed the chosen name; 30-day lock
  updatedAt: now(),
}, (t) => [uniqueIndex('profiles_display_name_lower_idx').on(sql`lower(${t.displayName})`), uniqueIndex('profiles_username_idx').on(t.username)]);

export const topics = pgTable('topics', {
  slug: text('slug').primaryKey(),
  name: text('name').notNull(),
  sort: integer('sort').notNull().default(0),
});

export const status = pgEnum('article_status', ['draft', 'pending', 'published', 'rejected']);

export const articles = pgTable('articles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  bodyMd: text('body_md').notNull().default(''),
  topicSlug: text('topic_slug').notNull().references(() => topics.slug),
  authorId: text('author_id').notNull(),
  isOwnerPost: boolean('is_owner_post').notNull().default(false),
  status: status('status').notNull().default('draft'),
  reviewNote: text('review_note'),
  submittedAt: timestamp('submitted_at', { withTimezone: true }),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  updatedAt: now(),
  aiReview: jsonb('ai_review'), // advisory classifier output for the owner queue; see src/lib/classify.ts
  aiReviewedAt: timestamp('ai_reviewed_at', { withTimezone: true }),
  heroUrl: text('hero_url'),
  heroAlt: text('hero_alt').notNull().default(''),
  heroBytes: integer('hero_bytes').notNull().default(0),
  heroHash: text('hero_hash'),
  heroW: integer('hero_w'),
  heroH: integer('hero_h'),
  search: tsvector('search').generatedAlwaysAs((): SQL => sql`setweight(to_tsvector('english', title), 'A') || setweight(to_tsvector('english', summary), 'B') || to_tsvector('english', body_md)`),
}, (t) => [
  index('articles_status_pub_idx').on(t.status, t.publishedAt.desc()),
  index('articles_topic_pub_idx').on(t.topicSlug, t.publishedAt.desc()),
  index('articles_author_idx').on(t.authorId),
  index('articles_search_idx').using('gin', t.search),
]);

export const commentStatus = pgEnum('comment_status', ['visible', 'hidden']);

export const comments = pgTable('comments', {
  id: serial('id').primaryKey(),
  articleId: integer('article_id').notNull().references(() => articles.id, { onDelete: 'cascade' }),
  parentId: integer('parent_id').references((): AnyPgColumn => comments.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull(),
  body: text('body').notNull(),
  status: commentStatus('status').notNull().default('visible'),
  createdAt: now(),
}, (t) => [index('comments_article_idx').on(t.articleId, t.createdAt), index('comments_user_idx').on(t.userId), index('comments_parent_idx').on(t.parentId), check('comments_len', sql`char_length(${t.body}) between 1 and 2000`)]);

export const commentReports = pgTable('comment_reports', {
  commentId: integer('comment_id').notNull().references(() => comments.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull(),
  reason: text('reason').notNull(),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.commentId, t.userId] }), index('comment_reports_user_idx').on(t.userId)]);

export const reactions = pgTable('reactions', {
  articleId: integer('article_id').notNull().references(() => articles.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull(),
  value: smallint('value').notNull(),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.articleId, t.userId] }), index('reactions_user_idx').on(t.userId), check('reactions_value', sql`${t.value} in (-1, 1)`)]);

export const bookmarks = pgTable('bookmarks', {
  userId: text('user_id').notNull(),
  articleId: integer('article_id').notNull().references(() => articles.id, { onDelete: 'cascade' }),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.userId, t.articleId] })]);

export const rateEvents = pgTable('rate_events', {
  id: serial('id').primaryKey(),
  subject: text('subject').notNull(),
  key: text('key').notNull(),
  at: now(),
}, (t) => [index('rate_idx').on(t.subject, t.key, t.at)]);

export const auditLog = pgTable('audit_log', {
  id: serial('id').primaryKey(),
  userId: text('user_id'),
  action: text('action').notNull(),
  target: text('target'),
  ip: text('ip'),
  at: now(),
}, (t) => [index('audit_at_idx').on(t.at.desc())]);
