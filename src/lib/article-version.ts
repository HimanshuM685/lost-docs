import { eq, sql } from 'drizzle-orm';
import { articles } from '@/db/client';

/** Exact version of an article row: updated_at as text keeps microseconds, which a JS Date would lose. Any author edit changes it. */
export const versionSql = sql<string>`${articles.updatedAt}::text`;
export const versionIs = (v: string) => eq(versionSql, v);
