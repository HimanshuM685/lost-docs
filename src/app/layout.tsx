import type { Metadata } from 'next';
import { Bodoni_Moda, Source_Serif_4, Space_Mono } from 'next/font/google';
import './globals.css';

const display = Bodoni_Moda({ subsets: ['latin'], weight: '900', variable: '--font-display' });
const serif = Source_Serif_4({ subsets: ['latin'], weight: ['400', '600'], style: ['normal', 'italic'], variable: '--font-serif' });
const mono = Space_Mono({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-mono' });

const SITE = 'https://articles.007575.xyz';
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Lost Docs', template: '%s · Lost Docs' },
  description: 'First-hand knowledge the official docs leave out.',
  alternates: { types: { 'application/rss+xml': '/rss.xml' } },
  openGraph: { siteName: 'Lost Docs', type: 'website', images: ['/og/default'] },
  twitter: { card: 'summary_large_image' },
};

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${serif.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
