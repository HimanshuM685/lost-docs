/** Client-safe limits. The full check is checkUsername() in profile.ts. */
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const usernameRe = /^[a-z0-9_]{3,20}$/;

/** `/u/Asha` to `/u/asha`, else null. Runs in the proxy, so only one casing is ever cached. */
export function lowercaseProfile(pathname: string): string | null {
  const low = pathname.toLowerCase();
  return low !== pathname && pathname.startsWith('/u/') && usernameRe.test(low.slice(3)) ? low : null;
}
