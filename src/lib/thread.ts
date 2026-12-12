export type FlatComment = { id: number; parentId: number | null; userId: string; createdAt: Date | string; [k: string]: unknown };
export type Threaded<T extends FlatComment> = T & { replies: T[] };

/**
 * Turns a flat, chronologically sorted list into top-level comments with one level of replies.
 * A reply to a reply is attached to the top-level parent. Replies whose parent is missing
 * (hidden or deleted) are dropped so they never float without context.
 */
export function buildThread<T extends FlatComment>(rows: T[]): Threaded<T>[] {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const topOf = (r: T): T | undefined => {
    let cur: T | undefined = r;
    for (let i = 0; i < 5 && cur?.parentId != null; i++) cur = byId.get(cur.parentId);
    return cur && cur.parentId == null ? cur : undefined;
  };
  const tops = rows.filter((r) => r.parentId == null).map((r) => ({ ...r, replies: [] as T[] }));
  const idx = new Map(tops.map((t) => [t.id, t]));
  for (const r of rows) {
    if (r.parentId == null) continue;
    const top = topOf(r);
    if (top) idx.get(top.id)?.replies.push(r);
  }
  return tops;
}

export const REPORT_HIDE_AT = 3;
export const REPORT_REASONS = ['spam', 'abuse', 'off-topic', 'username', 'other'] as const;
export const REASON_LABEL: Record<(typeof REPORT_REASONS)[number], string> = { spam: 'Spam', abuse: 'Abuse', 'off-topic': 'Off-topic', username: 'Inappropriate username', other: 'Other' };
export type ReportReason = (typeof REPORT_REASONS)[number];

/** True when a comment should be hidden automatically pending owner review. */
export const shouldAutoHide = (distinctReports: number, status: 'visible' | 'hidden') => status === 'visible' && distinctReports >= REPORT_HIDE_AT;
