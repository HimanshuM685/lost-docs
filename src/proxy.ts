import { NextResponse, type NextRequest } from 'next/server';

const INTERNAL = '/owner-zone';
const BLOCKED = ['/admin', '/dev', INTERNAL, '/_o'];

/**
 * Owner area is served only under /<OWNER_PATH>. It is rewritten to an internal route;
 * the well-known paths and the internal path itself always 404. This is obscurity only:
 * every owner page and action still calls requireOwner().
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const secret = process.env.OWNER_PATH;
  const hit = (p: string) => pathname === p || pathname.startsWith(p + '/');

  if (BLOCKED.some(hit)) return NextResponse.rewrite(new URL('/__404', req.url), { status: 404 });

  if (secret && secret.length >= 16 && hit('/' + secret)) {
    const url = req.nextUrl.clone();
    url.pathname = INTERNAL + pathname.slice(secret.length + 1);
    const res = NextResponse.rewrite(url);
    res.headers.set('Cache-Control', 'no-store');
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
