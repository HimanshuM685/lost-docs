export type Status = 'draft' | 'pending' | 'published' | 'rejected';
export type Decision = 'approve' | 'rewrite' | 'reject' | 'run_ai' | 'set_topic';

/** Statuses an author can still edit or withdraw. Shared by the submission actions and the owner topic action. */
export const AUTHOR_EDITABLE = ['draft', 'pending', 'rejected'] as const;

/** What the owner may do to an article in a given status. The SQL in the actions reads from this table too. */
const ALLOWED: Record<Decision, readonly Status[]> = {
  approve: ['pending'],
  rewrite: ['pending'],
  reject: ['pending'],
  run_ai: ['pending'],
  set_topic: AUTHOR_EDITABLE,
};
export const statusesFor = (d: Decision) => [...ALLOWED[d]];
export const canTransition = (from: string, d: Decision) => (ALLOWED[d] as readonly string[]).includes(from);

/** Form ids arrive as strings: accept only positive safe integers, never NaN or 0. */
export function positiveInt(v: unknown): number | null {
  const n = typeof v === 'string' && /^\d{1,9}$/.test(v) ? Number(v) : NaN;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

export const COMMENT_OPS = ['hide', 'show', 'delete'] as const;
export type CommentOp = (typeof COMMENT_OPS)[number];
export const asCommentOp = (v: unknown): CommentOp | null => (COMMENT_OPS as readonly string[]).includes(String(v)) ? (v as CommentOp) : null;

/**
 * Queue filters carried through a form post so a decision returns to the same filtered page.
 * Only known keys with sane values survive, so the redirect can never carry anything else.
 */
export function backQuery(raw: unknown): string {
  const src = new URLSearchParams(typeof raw === 'string' ? raw.slice(0, 500) : '');
  const out = new URLSearchParams();
  const q = src.get('q')?.trim().slice(0, 100); if (q) out.set('q', q);
  const topic = src.get('topic'); if (topic && /^[a-z0-9-]{1,30}$/.test(topic)) out.set('topic', topic);
  if (src.get('sort') === 'new') out.set('sort', 'new');
  const page = positiveInt(src.get('page') ?? ''); if (page && page > 1) out.set('page', String(page));
  return out.toString();
}
