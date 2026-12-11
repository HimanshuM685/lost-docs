import { AdInit } from '@/components/ads';
import { Footer, Masthead } from '@/components/chrome';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Masthead />
      <main className="page">{children}</main>
      <Footer />
      <AdInit />
    </>
  );
}
