/** Client-safe rules for the 14-day account deletion. */
export const GRACE_DAYS = 14;
export const DELETE_PHRASE = 'delete my account';

export type AccountState = 'active' | 'pending' | 'expired';

/** Pending: deletion requested, still restorable. Expired: past the grace period, waiting for the owner's cleanup. */
export function accountState(deleteAfter: Date | string | null | undefined, now = new Date()): AccountState {
  if (!deleteAfter) return 'active';
  return new Date(deleteAfter).getTime() > now.getTime() ? 'pending' : 'expired';
}

const norm = (s: unknown) => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
export const emailMatches = (typed: unknown, email: string) => norm(typed) === norm(email);
export const phraseMatches = (typed: unknown) => norm(typed) === DELETE_PHRASE;
