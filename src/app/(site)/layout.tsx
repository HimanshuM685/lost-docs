import { AdInit } from '@/components/ads';
import { SiteAnalytics } from '@/components/analytics';
import { CompactFooter, Footer, Masthead } from '@/components/chrome';
import { MotionProvider } from '@/components/motion';
import { FooterSwitch } from '@/components/footer-switch';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <Masthead />
      <main className="page">{children}</main>
      <FooterSwitch full={<Footer />} compact={<CompactFooter />} />
      <AdInit />
      <SiteAnalytics />
    </MotionProvider>
  );
}
