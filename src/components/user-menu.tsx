'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { initialOf } from '@/lib/profile';

type Me = { displayName: string; email: string; image: string | null };

export function UserMenu() {
  const { data, isPending } = authClient.useSession();
  const sessionUser = data?.user as { name?: string; email?: string; image?: string | null } | undefined;
  const [me, setMe] = useState<Me | null>(null);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!sessionUser) { setMe(null); return; }
    let live = true;
    fetch('/api/me', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (live && j) setMe(j); }).catch(() => {});
    return () => { live = false; };
  }, [sessionUser?.email]);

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

  if (isPending) return <span className="user-slot" aria-hidden="true" />;
  if (!sessionUser) return <Link href="/login">Sign in</Link>;

  const name = me?.displayName ?? sessionUser.name ?? sessionUser.email ?? 'Account';
  const image = me?.image ?? sessionUser.image ?? null;
  const close = () => setOpen(false);
  return (
    <div className="user-menu" ref={root}>
      <button ref={button} type="button" className="avatar-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`Account menu for ${name}`} onClick={() => setOpen((o) => !o)}>
        {image
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={image} alt="" width={32} height={32} referrerPolicy="no-referrer" />
          : <span>{initialOf(name)}</span>}
      </button>
      {open && (
        <div className="menu" role="menu" aria-label="Account">
          <div className="menu-head"><b>{name}</b><span>{me?.email ?? sessionUser.email}</span></div>
          <Link role="menuitem" href="/account" onClick={close}>Profile</Link>
          <Link role="menuitem" href="/account#name" onClick={close}>Account settings</Link>
          <Link role="menuitem" href="/account#saved" onClick={close}>Bookmarks</Link>
          <Link role="menuitem" href="/account#comments" onClick={close}>Your comments</Link>
          <Link role="menuitem" href="/write" onClick={close}>Write an article</Link>
          <Link role="menuitem" href="/write-for-us" onClick={close}>Writing guide</Link>
          <button role="menuitem" type="button" onClick={(ev) => { const b = ev.currentTarget; b.disabled = true; b.textContent = 'Signing out…'; authClient.signOut().then(() => { window.location.href = '/'; }).catch(() => { b.disabled = false; b.textContent = 'Sign out'; }); }}>Sign out</button>
        </div>
      )}
    </div>
  );
}
