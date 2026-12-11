'use client';
import { authClient } from '@/lib/auth-client';

export function SignOutButton() {
  return <button onClick={() => authClient.signOut().then(() => (window.location.href = '/'))}>Sign out</button>;
}

export function GoogleButton() {
  return <button onClick={() => authClient.signIn.social({ provider: 'google', callbackURL: '/account' })}>Continue with Google</button>;
}
