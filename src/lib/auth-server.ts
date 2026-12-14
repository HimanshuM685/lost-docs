import { createNeonAuth } from '@neon/auth/next/server';
import { need } from './env';

export const auth = createNeonAuth({
  baseUrl: need('NEON_AUTH_BASE_URL'),
  cookies: { secret: need('NEON_AUTH_COOKIE_SECRET', 32) },
});
