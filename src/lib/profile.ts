import { z } from 'zod';
import { USERNAME_MAX, USERNAME_MIN, usernameRe } from './username';

const RESERVED = ['owner', 'admin', 'administrator', 'editor', 'moderator', 'mod', 'staff', 'lostdocs', 'lost docs', 'support', 'deleted', 'anonymous', 'everyone'];

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Letters, numbers, spaces and a few name punctuation marks. No HTML, no line breaks. */
const NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} .'’_-]*$/u;

export type NameCheck = { ok: true; name: string } | { ok: false; error: string };

export function checkDisplayName(raw: unknown, opts: { isOwner: boolean; ownerName: string }): NameCheck {
  const parsed = z.string().transform((s) => s.replace(/\s+/g, ' ').trim()).pipe(z.string().min(2).max(40)).safeParse(raw);
  if (!parsed.success) return { ok: false, error: 'Use 2 to 40 characters.' };
  const name = parsed.data;
  if (!NAME_RE.test(name)) return { ok: false, error: 'Use letters, numbers, spaces and . \' - _ only.' };
  // Names are not a place for links, emails or promotion; and a number alone is not a name.
  if (/(https?:|:\/\/|www\.|@|\.(com|net|org|io|dev|xyz|app|co|me|in|ai|gg|ly)\b)/i.test(name) || /^[\p{N} ._'’-]+$/u.test(name)) return { ok: false, error: 'A name cannot be a link, an email address or only numbers.' };
  if (!opts.isOwner) {
    const key = squash(name);
    if (RESERVED.some((r) => key === squash(r)) || key === squash(opts.ownerName))
      return { ok: false, error: 'That name is reserved. Pick another.' };
  }
  return { ok: true, name };
}

/** The handle in /u/<username>. Always stored lowercase. */
export function checkUsername(raw: unknown, opts: { isOwner: boolean; ownerName: string }): NameCheck {
  const name = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (name.length < USERNAME_MIN || name.length > USERNAME_MAX) return { ok: false, error: `Use ${USERNAME_MIN} to ${USERNAME_MAX} characters.` };
  if (!usernameRe.test(name)) return { ok: false, error: 'Use letters, numbers and underscores only.' };
  if (!/[a-z]/.test(name)) return { ok: false, error: 'Include at least one letter.' };
  const key = squash(name);
  if (!opts.isOwner && (RESERVED.some((r) => key === squash(r)) || key === squash(opts.ownerName))) return { ok: false, error: 'That username is reserved. Pick another.' };
  return { ok: true, name };
}

export const initialOf = (name: string) => (name.trim()[0] ?? '?').toUpperCase();

export const NAME_CHANGE_DAYS = 30;

/** One chosen-name change per 30 days. `unlocksAt` is when the next change is allowed (null when allowed now). */
export function nextNameChange(lastChangedAt: Date | null | undefined, now = new Date()): { allowed: boolean; unlocksAt: Date | null } {
  if (!lastChangedAt) return { allowed: true, unlocksAt: null };
  const unlocksAt = new Date(lastChangedAt.getTime() + NAME_CHANGE_DAYS * 86_400_000);
  return unlocksAt.getTime() <= now.getTime() ? { allowed: true, unlocksAt: null } : { allowed: false, unlocksAt };
}

export const fmtUnlock = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
