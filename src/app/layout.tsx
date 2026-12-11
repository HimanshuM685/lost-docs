import type { Metadata } from 'next';
import { Bricolage_Grotesque, Hanken_Grotesk, JetBrains_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { THEME_BOOT } from '@/lib/theme';
import { SITE } from '@/lib/site';
import './globals.css';

// Open substitutes for TechCrunch's licensed Yellix (display) and NB International (text). See README "Fonts".
const display = Bricolage_Grotesque({ subsets: ['latin'], weight: ['700', '800'], variable: '--font-display' });
const sans = Hanken_Grotesk({ subsets: ['latin'], weight: ['400', '500', '600', '700'], style: ['normal', 'italic'], variable: '--font-sans' });
const code = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-code' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: 'Lost Docs', template: '%s · Lost Docs' },
  description: 'First-hand knowledge the official docs leave out.',
  alternates: { canonical: './', types: { 'application/rss+xml': '/rss.xml' } },
  openGraph: { url: './', siteName: 'Lost Docs', type: 'website', images: ['/og/default'] },
  twitter: { card: 'summary_large_image' },
  other: { 'color-scheme': 'light dark' },
};

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${code.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} /></head>
      <body>{children}<Analytics /></body>
    </html>
  );
}
