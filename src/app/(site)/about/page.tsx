import { SITE } from '@/lib/site';
export const metadata = { title: 'About' };
export default function About() {
  return (
    <>
      <h1 className="page-title">About Lost Docs</h1>
      <div className="prose" style={{ maxWidth: 700, marginTop: 16 }}>
        <p>Lost Docs is a technical publication for first-hand knowledge that official docs and tutorials leave out: the failure modes, the undocumented behaviour, the thing that only shows up once you run it.</p>
        <p><b>Our promise:</b> every article comes from something actually built or run. If an article shows a command, it was run. If it shows a screenshot, it was taken.</p>
        <p>Topics: Cloud, DevOps, Web3 and Agents. New articles roughly twice a week.</p>
        <p>Written by <a href={SITE.author.url}>{SITE.author.name}</a>. Part of the <a href={SITE.parent}>007575.xyz</a> family. Corrections welcome via the <a href="/contact">contact page</a>.</p>
      </div>
    </>
  );
}
