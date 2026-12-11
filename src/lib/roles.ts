/** Owner = verified email equal to OWNER_EMAIL. Pure so it can be tested. */
export function isOwnerUser(u: { email?: string | null; emailVerified?: boolean } | null | undefined, ownerEmail = process.env.OWNER_EMAIL) {
  return !!u && !!ownerEmail && u.emailVerified === true && !!u.email && u.email.trim().toLowerCase() === ownerEmail.trim().toLowerCase();
}
