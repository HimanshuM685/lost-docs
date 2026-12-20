'use client';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { SignOutButton } from './auth-link';
import { initialOf } from '@/lib/profile';

export type Me = { displayName: string; username: string | null; deleteAfter: string | null; email: string; image: string | null };

/** One request per page load, shared by the header, the mobile menu and the account popup. A failed request is retried on the next mount. */
let mePromise: Promise<Me | null> | undefined;
export const loadMe = () => (mePromise ??= fetch('/api/me', { cache: 'no-store' })
  .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Me | null>; })
  .catch(() => { mePromise = undefined; return null; }));

export function UserMenu() {
  const [me, setMe] = useState<Me | null | undefined>(undefined); // undefined while loading
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let live = true;
    loadMe().then((j) => { if (live) setMe(j); });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); button.current?.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const items = Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
        if (!items.length) return;
        e.preventDefault();
        const i = items.indexOf(document.activeElement as HTMLElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (me === undefined) return <span className="user-slot" aria-hidden="true" />;
  if (!me) return <Link href="/login">Sign in</Link>;

  const { displayName: name, image } = me;
  const close = () => setOpen(false);
  return (
    <div className="user-menu" ref={root}>
      <button ref={button} type="button" className="avatar-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`Account menu for ${name}`} onClick={() => setOpen((o) => !o)}>
        {image
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={image} alt="" width={32} height={32} referrerPolicy="no-referrer" />
          : <span>{initialOf(name)}</span>}
      </button>
      <AnimatePresence>{open && (
        <m.div className="menu" role="menu" aria-label="Account" style={{ transformOrigin: 'top right' }}
          initial={{ opacity: 0, scale: 0.96, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: -4 }} transition={{ duration: 0.14 }}>
          <div className="menu-head"><b>{name}</b><span>{me.email}</span></div>
          <Link role="menuitem" href="/account" onClick={close}>Profile</Link>
          <Link role="menuitem" href="/account#name" onClick={close}>Account settings</Link>
          <Link role="menuitem" href="/account#saved" onClick={close}>Bookmarks</Link>
          <Link role="menuitem" href="/account#comments" onClick={close}>Your comments</Link>
          <Link role="menuitem" href="/write" onClick={close}>Write an article</Link>
          <Link role="menuitem" href="/write-for-us" onClick={close}>Writing guide</Link>
          <SignOutButton role="menuitem" />
        </m.div>
      )}</AnimatePresence>
    </div>
  );
}
