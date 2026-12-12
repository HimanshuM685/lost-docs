import { SITE } from '@/lib/site';
export const metadata = { title: 'About' };
export default function About() {
  return (
    <>
      <h1 className="page-title">About Lost Docs</h1>
      <div className="prose" style={{ maxWidth: 700, marginTop: 16 }}>
        <p>Lost Docs is a technical publication for first-hand knowledge that official docs and tutorials leave out: the failure modes, the undocumented behaviour, the thing that only shows up once you run it.</p>
        <p><b>Our promise:</b> every article comes from something actually built or run. If an article shows a command, it was run. If it shows a screenshot, it was taken.</p>
        <p>Topics include Cloud, DevOps, Web3, Agents, Security, Backend, Frontend, Systems, Data, Tooling and Stories. New articles roughly twice a week. Want to contribute? Read the <a href="/write-for-us">writing guide</a>.</p>
        <p>Written by <a href={SITE.author.url}>{SITE.author.name}</a>. Part of the <a href={SITE.parent}>007575.xyz</a> family. Corrections welcome via the <a href="/contact">contact page</a>.</p>
      </div>
    </>
  );
}
