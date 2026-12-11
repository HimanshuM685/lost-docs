import type { Metadata } from 'next';
import { Bodoni_Moda, Source_Serif_4, Space_Mono } from 'next/font/google';
import { SITE } from '@/lib/site';
import './globals.css';

const display = Bodoni_Moda({ subsets: ['latin'], weight: '900', variable: '--font-display' });
const serif = Source_Serif_4({ subsets: ['latin'], weight: ['400', '600'], style: ['normal', 'italic'], variable: '--font-serif' });
const mono = Space_Mono({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-mono' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: 'Lost Docs', template: '%s · Lost Docs' },
  description: 'First-hand knowledge the official docs leave out.',
  alternates: { canonical: './', types: { 'application/rss+xml': '/rss.xml' } },
  openGraph: { url: './', siteName: 'Lost Docs', type: 'website', images: ['/og/default'] },
  twitter: { card: 'summary_large_image' },
};

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${serif.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
