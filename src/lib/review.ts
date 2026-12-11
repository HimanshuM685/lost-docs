export type Status = 'draft' | 'pending' | 'published' | 'rejected';
export type Decision = 'approve' | 'rewrite' | 'reject' | 'run_ai' | 'set_topic';

/** What the owner may do to an article in a given status. Anything else is refused, whatever the client sends. */
const ALLOWED: Record<Decision, Status[]> = {
  approve: ['pending'],
  rewrite: ['pending'],
  reject: ['pending'],
  run_ai: ['pending'],
  set_topic: ['draft', 'pending', 'rejected'],
};
export const canTransition = (from: string, d: Decision) => (ALLOWED[d] as string[]).includes(from);

/** Form ids arrive as strings: accept only positive safe integers, never NaN or 0. */
export function positiveInt(v: unknown): number | null {
  const n = typeof v === 'string' && /^\d{1,9}$/.test(v) ? Number(v) : NaN;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

export const COMMENT_OPS = ['hide', 'show', 'delete'] as const;
export type CommentOp = (typeof COMMENT_OPS)[number];
export const asCommentOp = (v: unknown): CommentOp | null => (COMMENT_OPS as readonly string[]).includes(String(v)) ? (v as CommentOp) : null;
