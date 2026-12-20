'use client';
import { useEffect, useRef, useState } from 'react';
import { restoreAccount, type ProfileState } from '@/app/actions/profile';
import { accountState } from '@/lib/account-state';
import { SignOutButton } from './auth-link';
import { loadMe, type Me } from './user-menu';
import { UsernameForm } from './username-form';

const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** Required popup for signed-in readers who must act first: restore (or not) an account being deleted, or pick a username. Checked once per page load. */
export function AccountPrompt() {
  const [me, setMe] = useState<Me | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let live = true;
    loadMe().then((j) => { if (live && j && (j.deleteAfter || !j.username)) setMe(j); });
    return () => { live = false; };
  }, []);
  useEffect(() => { if (me) ref.current?.showModal(); }, [me]);
  if (!me) return null;
  const state = accountState(me.deleteAfter);
  // `me` is the object loadMe() caches, so updating it stops the popup from returning when this layout remounts.
  const restore = async () => {
    setBusy(true); setErr('');
    const r: ProfileState = await restoreAccount().catch(() => ({ error: 'That did not work. Please try again.' }));
    if (r?.ok) { me.deleteAfter = null; window.location.reload(); return; } // pages hid this account: reload to show it again
    setBusy(false); setErr(r?.error ?? 'That did not work. Please try again.');
  };
  return (
    <dialog ref={ref} className="username-dialog" aria-labelledby="prompt-h" onCancel={(e) => e.preventDefault()}
      onClose={() => ref.current?.showModal() /* browsers let a second Escape through onCancel */}>
      {state === 'pending' ? (
        <>
          <h2 id="prompt-h">Your account is being deleted</h2>
          <p>It will be deleted for good on <b>{fmt(me.deleteAfter!)}</b>. Restore it to keep your profile, comments and bookmarks.</p>
          {err && <p className="err" role="alert">{err}</p>}
          <div className="profile-actions"><button className="btn primary" disabled={busy} onClick={restore}>{busy ? 'Restoring…' : 'Restore account'}</button><SignOutButton className="btn" /></div>
        </>
      ) : state === 'expired' ? (
        <>
          <h2 id="prompt-h">This account has been deleted</h2>
          <p>The 14 days to restore it have passed. Your data is being removed.</p>
          <div className="profile-actions"><SignOutButton className="btn" /></div>
        </>
      ) : (
        <>
          <h2 id="prompt-h">Choose a username</h2>
          <p>Everyone on Lost Docs now has one. It is the address of your public page.</p>
          <UsernameForm onSaved={(name) => { me.username = name; setMe(null); }}><SignOutButton className="btn" /></UsernameForm>
        </>
      )}
    </dialog>
  );
}
