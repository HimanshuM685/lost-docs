import { z } from 'zod';

const RESERVED = ['owner', 'admin', 'administrator', 'editor', 'moderator', 'mod', 'staff', 'lostdocs', 'lost docs', 'support'];

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Letters, numbers, spaces and a few name punctuation marks. No HTML, no line breaks. */
const NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} .'’_-]*$/u;

export type NameCheck = { ok: true; name: string } | { ok: false; error: string };

export function checkDisplayName(raw: unknown, opts: { isOwner: boolean; ownerName: string }): NameCheck {
  const parsed = z.string().transform((s) => s.replace(/\s+/g, ' ').trim()).pipe(z.string().min(2).max(40)).safeParse(raw);
  if (!parsed.success) return { ok: false, error: 'Use 2 to 40 characters.' };
  const name = parsed.data;
  if (!NAME_RE.test(name)) return { ok: false, error: 'Use letters, numbers, spaces and . \' - _ only.' };
  if (!opts.isOwner) {
    const key = squash(name);
    if (RESERVED.some((r) => key === squash(r)) || key === squash(opts.ownerName))
      return { ok: false, error: 'That name is reserved. Pick another.' };
  }
  return { ok: true, name };
}

export const initialOf = (name: string) => (name.trim()[0] ?? '?').toUpperCase();
