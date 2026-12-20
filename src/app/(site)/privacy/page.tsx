import { SITE } from '@/lib/site';
export const metadata = { title: 'Privacy policy' };
export default function Privacy() {
  const host = new URL(SITE.url).host;
  return (
    <>
      <h1 className="page-title">Privacy policy</h1>
      <div className="prose" style={{ maxWidth: 700, marginTop: 16 }}>
        <p>Last updated: 21 December 2026. This policy covers {host} (Lost Docs).</p>

        <h2>What we collect</h2>
        <p>
          Lost Docs lets readers create optional accounts and leave comments on articles. We
          collect only what you provide: an email address and display name when you sign up, a
          public username you choose, and
          the text of any comments you post. If you email us directly we keep the message to
          reply to it. Search queries are used to return results and are not stored.
        </p>
        <p>
          We do not sell personal data. We do not share it with third parties except as described
          below (advertising and analytics).
        </p>

        <h2>Images and article review</h2>
        <p>
          We store only the headline image of an article. Other images inside an article are loaded
          from the public host its author chose (for example Imgur), so that host can see your IP
          address when you view the page. We ask your browser not to send a referrer. When an
          article is submitted for publication, its text may be sent to Google&apos;s Gemini API to
          help the editor read it; a person makes every publishing decision.
        </p>

        <h2>Advertising</h2>
        <p>
          We use Google AdSense to show ads. Google and its partners may use cookies to serve ads
          based on your visits to this and other sites. You can opt out or manage preferences at{' '}
          <a href="https://adssettings.google.com">Google Ad Settings</a> or{' '}
          <a href="https://www.aboutads.info">aboutads.info</a>. Visitors in the European Economic
          Area, UK and Switzerland see a consent prompt before personalised ads are shown and can
          accept or decline ad personalisation. See our{' '}
          <a href="/cookies">Cookies policy</a> for details of the cookies AdSense sets.
        </p>

        <h2>Analytics</h2>
        <p>
          We use <a href="https://vercel.com/analytics">Vercel Analytics</a> to understand how
          pages are used. It records page views and referrers in aggregate. It does not use
          cookies, does not track individuals across sessions, and does not store IP addresses or
          personal identifiers. No data collected by Vercel Analytics is shared with third parties
          for advertising. See{' '}
          <a href="https://vercel.com/legal/privacy-policy">Vercel&apos;s privacy policy</a> for
          full details.
        </p>

        <h2>Third-party links</h2>
        <p>
          Articles link to external sites. We are not responsible for their privacy practices.
        </p>

        <h2>Data retention and deletion</h2>
        <p>
          Account data and comments are kept for as long as your account is active. You can delete
          individual comments from your profile page. You can also download your data or delete your
          account there. Your profile and comments are hidden as soon as you ask, and you can restore
          the account by signing in within 14 days. After that, deleting removes your profile, likes,
          bookmarks, unpublished submissions, your sign-in record and comments (comments that have replies are blanked so other readers' replies stay).
          Articles already published stay, with your name removed. Need help? Email{' '}
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
        </p>

        <h2>Contact</h2>
        <p>
          Questions about this policy: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
        </p>
      </div>
    </>
  );
}
