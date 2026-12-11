import { SITE } from '@/lib/site';
export const metadata = { title: 'Cookies policy' };
export default function Cookies() {
  const host = new URL(SITE.url).host;
  return (
    <>
      <h1 className="page-title">Cookies policy</h1>
      <div className="prose" style={{ maxWidth: 700, marginTop: 16 }}>
        <p>Last updated: 11 December 2026. This policy covers {host} (Lost Docs).</p>
        <p>
          Cookies are small text files placed on your device by a website. This page explains
          which cookies Lost Docs sets, why, and how you can control them.
        </p>

        <h2>Cookies we set</h2>
        <h3>Authentication session cookie</h3>
        <p>
          If you create an account and sign in, we set one session cookie so the site remembers
          you between page loads. This cookie is:
        </p>
        <ul>
          <li><b>Name:</b> <code>better-auth.session_token</code> (and a related CSRF token)</li>
          <li><b>Purpose:</b> Keeps you signed in.</li>
          <li><b>Duration:</b> Session; expires when you sign out or after 30 days of inactivity.</li>
          <li><b>Type:</b> Strictly necessary. The site cannot function correctly for signed-in
            users without it.</li>
        </ul>
        <p>
          If you do not create an account, this cookie is never set.
        </p>

        <h2>Third-party cookies</h2>
        <h3>Google AdSense (advertising)</h3>
        <p>
          We use Google AdSense to display ads on article pages. Google and its advertising
          partners set cookies on your device to show you ads relevant to your interests based on
          your activity across websites. The main cookies are:
        </p>
        <ul>
          <li>
            <b>__gads, __gpi, __eoi</b> — Set by Google to track ad impressions and prevent the
            same ad being shown too many times. Duration: up to 13 months.
          </li>
          <li>
            <b>IDE</b> — Set by Google DoubleClick to build a profile of your interests and show
            relevant ads. Duration: up to 13 months.
          </li>
          <li>
            <b>ANID, NID</b> — Set by Google for ad personalisation. Duration: up to 6 months.
          </li>
        </ul>
        <p>
          Visitors in the European Economic Area, UK and Switzerland will see a consent prompt
          before any personalised ad cookies are set. You can change or withdraw consent at any
          time by clearing your cookies and revisiting the site.
        </p>
        <p>
          Regardless of location, you can opt out of personalised advertising at{' '}
          <a href="https://adssettings.google.com">Google Ad Settings</a> or via{' '}
          <a href="https://www.aboutads.info">aboutads.info</a>.
        </p>

        <h2>Cookies we do not set</h2>
        <p>
          We use Vercel Analytics for page-view measurement. Vercel Analytics is cookieless — it
          does not set any cookies on your device.
        </p>

        <h2>How to control cookies</h2>
        <p>
          All major browsers let you view, block and delete cookies through their settings:
        </p>
        <ul>
          <li><a href="https://support.google.com/chrome/answer/95647">Google Chrome</a></li>
          <li><a href="https://support.mozilla.org/en-US/kb/enhanced-tracking-protection-firefox-desktop">Mozilla Firefox</a></li>
          <li><a href="https://support.apple.com/en-gb/guide/safari/sfri11471/mac">Apple Safari</a></li>
          <li><a href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09">Microsoft Edge</a></li>
        </ul>
        <p>
          Blocking strictly necessary cookies will prevent sign-in from working. Blocking
          third-party cookies will prevent personalised ads but non-personalised ads may still
          appear.
        </p>

        <h2>Changes to this policy</h2>
        <p>
          We will update this page if the cookies we use change. The date at the top of the page
          shows when it was last revised.
        </p>

        <h2>Contact</h2>
        <p>
          Questions: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
        </p>
      </div>
    </>
  );
}
