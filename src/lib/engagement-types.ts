import { buildThread } from './thread';

/** Client-safe: types plus pure mapping. DB access lives in engagement-data.ts. */
export type Reply = { id: number; userId: string; username: string | null; name: string; image: string | null; body: string; at: string; mine: boolean; badge: 'owner' | 'author' | null; reported: boolean };
export type Thread = Reply & { replies: Reply[] };
export type Engagement = {
  signedIn: boolean; likes: number; dislikes: number; mine: -1 | 0 | 1; bookmarked: boolean;
  total: number; comments: Thread[]; error?: string;
};
/** Same for every reader, so it can sit in a CDN. */
export type PublicData = { likes: number; dislikes: number; total: number; comments: Thread[] };
/** Specific to the signed-in reader. Never cached. */
export type MeData = { userId: string | null; mine: -1 | 0 | 1; bookmarked: boolean; reportedIds: number[] };

export type CommentRow = { id: number; parentId: number | null; userId: string; createdAt: Date; body: string; name: string | null; username: string | null; image: string | null; email: string | null };

/** Rows to threads. The email is used for the owner badge only and is never copied into the output. */
export function toThread(rows: CommentRow[], art: { authorId: string; isOwnerPost: boolean } | undefined, ownerEmail?: string): Thread[] {
  const oe = ownerEmail?.trim().toLowerCase();
  const view = (r: CommentRow): Reply => ({
    id: r.id, userId: r.userId, username: r.username, name: r.name ?? 'Reader', image: r.image ?? null, body: r.body, at: r.createdAt.toISOString(), mine: false, reported: false,
    badge: oe && r.email?.toLowerCase() === oe ? 'owner' : art && !art.isOwnerPost && r.userId === art.authorId ? 'author' : null,
  });
  return buildThread(rows).map((t) => ({ ...view(t), replies: t.replies.map(view) }));
}

/** Overlays the reader's own flags (own comments, reports) on the shared public data. */
export function withMe(p: PublicData, m: MeData, error?: string): Engagement {
  const reported = new Set(m.reportedIds);
  const mark = (r: Reply): Reply => ({ ...r, mine: !!m.userId && r.userId === m.userId, reported: reported.has(r.id) });
  return {
    signedIn: !!m.userId, likes: p.likes, dislikes: p.dislikes, mine: m.mine, bookmarked: m.bookmarked, total: p.total, error,
    comments: p.comments.map((t) => ({ ...mark(t), replies: t.replies.map(mark) })),
  };
}

/** Instant UI for a like or dislike. The server reply replaces it, or the caller restores the old state on failure. */
export function flipReaction(e: Engagement, v: 1 | -1): Engagement {
  const next = e.mine === v ? 0 : v;
  const d = (x: 1 | -1) => (next === x ? 1 : 0) - (e.mine === x ? 1 : 0);
  return { ...e, mine: next, likes: Math.max(0, e.likes + d(1)), dislikes: Math.max(0, e.dislikes + d(-1)), error: undefined };
}
export const flipBookmark = (e: Engagement): Engagement => ({ ...e, bookmarked: !e.bookmarked, error: undefined });

/** Ids of comments written by the signed-in reader. */
export const myCommentIds = (e: Engagement) => new Set(e.comments.flatMap((t) => [t, ...t.replies]).filter((r) => r.mine).map((r) => r.id));
