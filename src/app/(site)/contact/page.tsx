import { SITE } from '@/lib/site';
export const metadata = { title: 'Contact' };
export default function Contact() {
  return (
    <>
      <h1 className="page-title">Contact</h1>
      <div className="prose" style={{ maxWidth: 700, marginTop: 16 }}>
        <p>Found an error, or want to suggest a topic? Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>. Corrections are fixed in the article and noted at the bottom.</p>
      </div>
    </>
  );
}
