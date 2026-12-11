'use client';
import Link from 'next/link';
import { authClient } from '@/lib/auth-client';

export function AuthLink() {
  const { data } = authClient.useSession();
  return data?.user ? <Link href="/account">Account</Link> : <Link href="/login">Sign in</Link>;
}

export function SignOutButton() {
  return <button onClick={() => authClient.signOut().then(() => (window.location.href = '/'))}>Sign out</button>;
}

export function GoogleButton() {
  return <button onClick={() => authClient.signIn.social({ provider: 'google', callbackURL: '/account' })}>Continue with Google</button>;
}
