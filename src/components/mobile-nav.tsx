'use client';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { TOPICS } from '@/lib/topics';
import { SITE } from '@/lib/site';
import { ThemeToggle } from './theme-toggle';
import { UserMenu } from './user-menu';

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  // Close on route change
  useEffect(() => { setOpen(false); }, [pathname]);

  // Lock body scroll while open; restore on close/unmount
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      // Move focus to the close button
      closeRef.current?.focus();
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  // Escape closes
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        hamburgerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    hamburgerRef.current?.focus();
  };

  return (
    <>
      <button
        ref={hamburgerRef}
        type="button"
        className="hamburger"
        aria-label={open ? 'Close navigation' : 'Open navigation'}
        aria-expanded={open}
        aria-controls="mobile-overlay"
        onClick={() => setOpen((o) => !o)}
      >
        {/* Three-bar / X drawn purely in CSS via box-shadow */}
        <span className="ham-icon" aria-hidden="true" data-open={open ? '' : undefined} />
      </button>

      <AnimatePresence>{open && (
        <m.div
          id="mobile-overlay"
          className="mobile-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
        >
          <div className="mobile-overlay-head">
            <span className="brand">{SITE.name}</span>
            <button
              ref={closeRef}
              type="button"
              className="overlay-close"
              aria-label="Close navigation"
              onClick={close}
            >
              {/* ✕ drawn with CSS */}
              <span aria-hidden="true" className="close-icon" />
            </button>
          </div>

          <nav aria-label="Topics" className="overlay-nav">
            {TOPICS.map((t, i) => (
              <m.div key={t.slug} initial={{ x: -12 }} animate={{ x: 0 }} transition={{ duration: 0.2, delay: i * 0.02, ease: 'easeOut' }}>
                <Link href={`/topics/${t.slug}`} onClick={close}>{t.name}</Link>
              </m.div>
            ))}
          </nav>

          <div className="overlay-divider" />

          <nav aria-label="Site" className="overlay-nav">
            <Link href="/search" onClick={close}>Search</Link>
            <a href={SITE.parent} onClick={close}>007575.xyz ↗</a>
          </nav>

          <div className="overlay-divider" />

          <div className="overlay-actions">
            <UserMenu />
            <ThemeToggle />
          </div>
        </m.div>
      )}</AnimatePresence>
    </>
  );
}
