'use client';
import { useEffect, useState } from 'react';
import { Spinner } from './spinner';

/** The auth SDK is about 70 KB gzipped, so it loads on click instead of on every page. */
const client = () => import('@/lib/auth-client').then((m) => m.authClient);

/** Busy and error state for a sign-in or sign-out call. Resets when the page is restored from the back/forward cache. */
function useAuthAction(fn: () => Promise<unknown>) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    const f = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false); };
    window.addEventListener('pageshow', f);
    return () => window.removeEventListener('pageshow', f);
  }, []);
  const go = () => {
    setBusy(true); setErr('');
    Promise.resolve(fn())
      .then((r) => { if ((r as { error?: unknown } | undefined)?.error) throw new Error('auth'); })
      .catch(() => { setBusy(false); setErr('That did not work. Please try again.'); });
  };
  return { busy, err, go };
}

type Btn = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'disabled'>;

/** Signs out and goes home. Also used right after a deletion request. */
export async function signOutAndLeave() {
  const r = await (await client()).signOut();
  if (!r?.error) window.location.href = '/';
  return r;
}

export function SignOutButton(p: Btn) {
  const { busy, err, go } = useAuthAction(signOutAndLeave);
  return <><button type="button" {...p} disabled={busy} aria-busy={busy} onClick={go}>{busy && <Spinner />}{busy ? 'Signing out…' : 'Sign out'}</button>{err && <span className="err" role="alert">{err}</span>}</>;
}

export function GoogleButton() {
  const { busy, err, go } = useAuthAction(async () => (await client()).signIn.social({ provider: 'google', callbackURL: '/account' }));
  return <><button type="button" disabled={busy} aria-busy={busy} onClick={go}>{busy && <Spinner />}{busy ? 'Redirecting to Google…' : 'Continue with Google'}</button>{err && <span className="err" role="alert">{err}</span>}</>;
}
