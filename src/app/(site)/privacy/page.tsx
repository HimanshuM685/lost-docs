import { SITE } from '@/lib/site';
export const metadata = { title: 'Privacy policy' };
export default function Privacy() {
  return (
    <>
      <h1 className="page-title">Privacy policy</h1>
      <div className="prose" style={{ maxWidth: 700, marginTop: 16 }}>
        <p>Last updated: 11 December 2026. This policy covers {new URL(SITE.url).host} (Lost Docs).</p>
        <h2>What we collect</h2>
        <p>Lost Docs has no public accounts and no comment forms. We do not collect personal data from readers directly. If you email us, we keep the message to reply to it. Search queries are used to return results and are not stored.</p>
        <h2>Advertising</h2>
        <p>We use Google AdSense to show ads. Google and its partners may use cookies to serve ads based on your visits to this and other sites. You can manage this at <a href="https://adssettings.google.com">Google Ad Settings</a> or <a href="https://www.aboutads.info">aboutads.info</a>. Visitors in the European Economic Area, UK and Switzerland see a consent message and can accept or decline ad personalisation.</p>
        <h2>Analytics</h2>
        <p>[TODO before launch: describe the analytics tool chosen, what it records, and its cookie use.]</p>
        <h2>Third-party links</h2>
        <p>Articles link to other sites. We are not responsible for their privacy practices.</p>
        <h2>Contact</h2>
        <p>Questions: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
      </div>
    </>
  );
}
