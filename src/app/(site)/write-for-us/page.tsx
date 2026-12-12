import Link from 'next/link';
import { EXAMPLES, IMAGE_HOSTING, LIMITS, PLACEMENT, PRINCIPLE, RULES, STARTER_TEMPLATE, STRUCTURE } from '@/lib/guidelines';
import { TOPICS } from '@/lib/topics';

export const metadata = {
  title: 'Write for us',
  description: 'How to write for Lost Docs: what we publish, the guidelines, how to structure an article, how to add images, and how review works.',
};

export default function WriteForUs() {
  return (
    <>
      <h1 className="page-title">Write for Lost Docs</h1>
      <div className="prose guide">
        <p>{PRINCIPLE}</p>
        <p>Our promise to readers is that every article comes from something you actually built or ran. If you show a command, you ran it. If you show a screenshot, you took it.</p>
        <div className="guide-cta">
          <Link className="btn primary" href="/write">Open the editor</Link>
          <a className="btn" href="#template">Jump to the template</a>
        </div>

        <h2 id="topics">What we publish</h2>
        <ul className="topics">
          {TOPICS.map((t) => <li key={t.slug}><b><Link href={`/topics/${t.slug}`}>{t.name}</Link></b>. {t.blurb}</li>)}
        </ul>

        <h2 id="balance">Technical, with a personal touch</h2>
        <p>Your story is welcome as the frame: why you built it, what went wrong, how it felt. The technical work has to carry the article. A reader should finish it able to learn or repeat the thing you built.</p>
        <div className="eg">
          <div><b>Works</b><p>{EXAMPLES.good}</p></div>
          <div className="no"><b>Does not work</b><p>{EXAMPLES.bad}</p></div>
        </div>
        <p>A good test: if you removed the personal paragraphs, would a useful technical article remain? If you removed the technical parts, would only a diary entry remain? Aim for the first.</p>

        <h2 id="placement">Where does my article go?</h2>
        <p>Lost Docs is for technical writing, not a discussion board. How much real tech your article has decides where it lands.</p>
        <ul>
          {PLACEMENT.map((p) => <li key={p.tech}><b>{p.tech}:</b> {p.where}. {p.text}</li>)}
        </ul>

        <h2 id="rules">The guidelines</h2>
        <ol className="rules">
          {RULES.map((r) => <li key={r.id}><b>{r.title}.</b> {r.text}</li>)}
        </ol>

        <h2 id="structure">How to structure it</h2>
        <ol className="steps">
          {STRUCTURE.map((s) => <li key={s.title}><b>{s.title}.</b> {s.text}</li>)}
        </ol>
        <p>Use <code>##</code> headings for these sections. Aim for at least a few hundred words; the editor needs {LIMITS.minChars} characters to submit and accepts up to {LIMITS.maxChars.toLocaleString()}.</p>
        <h3 id="template">Starter template</h3>
        <p>The editor can fill this in for you when the body is empty. Copy it here if you prefer to write elsewhere first.</p>
        <pre><code>{STARTER_TEMPLATE}</code></pre>

        <h2 id="format">Formatting</h2>
        <p>Write in Markdown: <code>## Heading</code>, <code>**bold**</code>, <code>*italic*</code>, <code>[text](https://link)</code>, lists with <code>-</code>, quotes with <code>&gt;</code>, and code fences with a language such as <code>```bash</code>. Raw HTML is removed. The editor has a toolbar and a live preview.</p>

        <h2 id="images">Images</h2>
        <p><b>Headline image.</b> Upload it in the editor under Settings. It is the only image we host: PNG, JPEG or WebP up to {LIMITS.heroMb} MB, converted to a small WebP. Add alt text.</p>
        <p><b>Images inside your article.</b> We do not host these. Upload them to Imgur or any other public image host, then paste the public link into your Markdown.</p>
        <ol className="steps">
          {IMAGE_HOSTING.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <p>Only link images you made or have the right to use. Keep the link public: if the host removes the image, it disappears from your article. Because the host serves the image, it can see the reader&apos;s IP address; we ask the browser not to send a referrer.</p>

        <h2 id="review">How review works</h2>
        <p>Sign in with Google, write, and press Submit for review. Your article becomes <b>pending</b>. You can still edit it or withdraw it back to a draft until it is approved. The editor reads every submission and then does one of three things: publishes it, sends it back with a note on what to change (you can edit and resubmit), or declines it with a reason. You see the outcome on your profile.</p>
        <p>The editor may use an automated assistant (Google Gemini) to help read a submission, which means the article text can be sent to that service. It only produces a report. A person makes every decision.</p>

        <h2 id="limits">Limits</h2>
        <ul>
          <li>Up to {LIMITS.submissionsPerDay} submissions a day.</li>
          <li>{LIMITS.minChars} characters to submit, {LIMITS.maxChars.toLocaleString()} at most.</li>
          <li>Your email must be verified with your sign-in provider.</li>
        </ul>

        <div className="guide-cta">
          <Link className="btn primary" href="/write">Open the editor</Link>
          <Link className="btn" href="/contact">Ask a question first</Link>
        </div>
      </div>
    </>
  );
}
