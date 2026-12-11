'use client';
import Script from 'next/script';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
const slot = process.env.NEXT_PUBLIC_ADSENSE_SLOT;

export const AdSlot = ({ id = 'end' }: { id?: string }) => <aside className="ad" data-ad={id} suppressHydrationWarning />;

/** Loads AdSense and fills .ad markers. Rendered only in the public layout (never admin). */
export function AdInit() {
  const path = usePathname();
  useEffect(() => {
    if (!client || !slot) return;
    document.documentElement.dataset.ads = '1';
    document.querySelectorAll('.ad:not([data-filled])').forEach((el) => {
      el.setAttribute('data-filled', '1');
      el.insertAdjacentHTML('beforeend', `<ins class="adsbygoogle" style="display:block" data-ad-client="${client}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`);
      try { ((window as any).adsbygoogle ||= []).push({}); } catch {}
    });
  }, [path]);
  if (!client) return null;
  return <Script async crossOrigin="anonymous" strategy="afterInteractive" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`} />;
}
