/** Owner = verified email equal to OWNER_EMAIL. Pure so it can be tested. */
export function isOwnerUser(u: { email?: string | null; emailVerified?: boolean } | null | undefined, ownerEmail = process.env.OWNER_EMAIL) {
  return !!u && !!ownerEmail && u.emailVerified === true && !!u.email && u.email.trim().toLowerCase() === ownerEmail.trim().toLowerCase();
}

/** The secret owner URL segment must be at least this long, or the owner area stays off. */
export const ownerPathOk = (p: string | undefined | null): p is string => !!p && p.length >= 16;

export type OwnerStatus = { state: 'owner'; path: string } | { state: 'reader' } | { state: 'misconfigured'; reason: string };

/** What the signed-in user should be told about the owner area. Never exposes the path to non-owners. */
export function ownerStatus(
  u: { email?: string | null; emailVerified?: boolean } | null | undefined,
  env: { OWNER_EMAIL?: string; OWNER_PATH?: string } = { OWNER_EMAIL: process.env.OWNER_EMAIL, OWNER_PATH: process.env.OWNER_PATH },
): OwnerStatus {
  const emailMatches = !!u?.email && !!env.OWNER_EMAIL && u.email.trim().toLowerCase() === env.OWNER_EMAIL.trim().toLowerCase();
  if (!emailMatches) return { state: 'reader' };
  if (u!.emailVerified !== true) return { state: 'misconfigured', reason: 'Your sign-in email is not verified, so owner access is disabled.' };
  if (!ownerPathOk(env.OWNER_PATH)) return { state: 'misconfigured', reason: 'OWNER_PATH is missing or shorter than 16 characters, so the owner area is switched off.' };
  return { state: 'owner', path: `/${env.OWNER_PATH}` };
}
