import type { NextConfig } from 'next';

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://pagead2.googlesyndication.com https://*.google.com https://*.googletagservices.com https://*.doubleclick.net https://*.adtrafficquality.google https://fundingchoicesmessages.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  "connect-src 'self' https:",
  'frame-src https:',
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const config: NextConfig = {
  poweredByHeader: false,
  // Vercel Functions cap request bodies at 4.5 MB; image (<=3.5 MB) + article text must fit.
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  images: { remotePatterns: [{ protocol: 'https', hostname: '*.public.blob.vercel-storage.com' }] },
  async headers() {
    const base = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
      { key: 'X-Frame-Options', value: 'DENY' },
    ];
    const noStore = [
      { source: '/account', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
      { source: '/api/me', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
      { source: '/api/account/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
    ];
    if (process.env.NODE_ENV !== 'production') return [{ source: '/:path*', headers: base }, ...noStore];
    return [{ source: '/:path*', headers: [...base, { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }, { key: 'Content-Security-Policy', value: csp }] }, ...noStore];
  },
};
export default config;
