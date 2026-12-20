'use client';
import { useEffect, useRef, useState } from 'react';
import { SignOutButton } from './auth-link';
import { loadMe, type Me } from './user-menu';
import { UsernameForm } from './username-form';

/** Signed-in readers without a username must pick one (or sign out) before going on. Checked once per page load. */
export function UsernamePrompt() {
  const [me, setMe] = useState<Me | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let live = true;
    loadMe().then((j) => { if (live && j && !j.username) setMe(j); });
    return () => { live = false; };
  }, []);
  useEffect(() => { if (me) ref.current?.showModal(); }, [me]);
  if (!me) return null;
  return (
    <dialog ref={ref} className="username-dialog" aria-labelledby="username-h" onCancel={(e) => e.preventDefault()}
      onClose={() => ref.current?.showModal() /* browsers let a second Escape through onCancel */}>
      <h2 id="username-h">Choose a username</h2>
      <p>Everyone on Lost Docs now has one. It is the address of your public page.</p>
      {/* `me` is the object loadMe() caches, so updating it stops the popup from returning when this layout remounts. */}
      <UsernameForm onSaved={(name) => { me.username = name; setMe(null); }}><SignOutButton className="btn" /></UsernameForm>
    </dialog>
  );
}
