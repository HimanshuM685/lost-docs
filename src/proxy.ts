import { NextResponse, type NextRequest } from 'next/server';
import { auth } from '@/lib/auth-server';
import { oldTopicPage } from '@/lib/paginate';
import { ownerPathOk } from '@/lib/roles';
import { lowercaseProfile } from '@/lib/username';

const INTERNAL = '/owner-zone';
const BLOCKED = ['/admin', '/dev', INTERNAL, '/_o'];
const VERIFIER = 'neon_auth_session_verifier';

// Completes Google sign-in: swaps the one-time verifier in the return URL for a session cookie, then redirects to the clean URL.
// Without this the user lands on /account with no session and is bounced back to /login.
const finishOAuth = auth.middleware({ loginUrl: '/login', publicRoutes: ['/'] });

/**
 * Owner area is served only under /<OWNER_PATH>. It is rewritten to an internal route;
 * the well-known paths and the internal path itself always 404. This is obscurity only:
 * every owner page and action still calls requireOwner().
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (req.nextUrl.searchParams.has(VERIFIER)) return finishOAuth(req);
  const moved = oldTopicPage(pathname, req.nextUrl.searchParams.get('page')) ?? lowercaseProfile(pathname);
  if (moved) return NextResponse.redirect(new URL(moved, req.url), 308);
  const secret = process.env.OWNER_PATH;
  const hit = (p: string) => pathname === p || pathname.startsWith(p + '/');

  if (BLOCKED.some(hit)) return NextResponse.rewrite(new URL('/__404', req.url), { status: 404 });

  if (ownerPathOk(secret) && hit('/' + secret)) {
    const url = req.nextUrl.clone();
    url.pathname = INTERNAL + pathname.slice(secret.length + 1);
    const res = NextResponse.rewrite(url);
    res.headers.set('Cache-Control', 'no-store');
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|_vercel/|favicon.ico).*)'] };
