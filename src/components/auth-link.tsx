'use client';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';

const Spin = () => <span className="adm-spin" aria-hidden="true" />;

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  return <button disabled={busy} aria-busy={busy} onClick={() => { setBusy(true); authClient.signOut().then(() => (window.location.href = '/')).catch(() => setBusy(false)); }}>{busy && <Spin />}{busy ? 'Signing out…' : 'Sign out'}</button>;
}

export function GoogleButton() {
  const [busy, setBusy] = useState(false);
  return <button disabled={busy} aria-busy={busy} onClick={() => { setBusy(true); Promise.resolve(authClient.signIn.social({ provider: 'google', callbackURL: '/account' })).catch(() => setBusy(false)); }}>{busy && <Spin />}{busy ? 'Redirecting to Google…' : 'Continue with Google'}</button>;
}
