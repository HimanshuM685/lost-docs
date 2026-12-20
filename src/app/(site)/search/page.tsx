import { ArticleRow } from '@/components/ArticleRow';
import { search } from '@/lib/articles';

export const metadata = { title: 'Search', robots: { index: false } };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? '').trim().slice(0, 100);
  const results = q ? await search(q) : [];
  return (
    <>
      <h1 className="page-title">Search</h1>
      <form action="/search" role="search" className="search-form">
        <input name="q" defaultValue={q} type="search" aria-label="Search articles" placeholder="Search articles" />
        <button className="btn primary">Search</button>
      </form>
      {q && !results.length && <p>No results for “{q}”.</p>}
      {results.map((a) => <ArticleRow key={a.id} a={a} />)}
    </>
  );
}
