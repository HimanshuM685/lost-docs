import { ArticleRow } from '@/components/ArticleRow';
import { search } from '@/lib/articles';

export const metadata = { title: 'Search', robots: { index: false } };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? '').trim().slice(0, 100);
  const results = q ? await search(q) : [];
  return (
    <>
      <h1 className="page-title">Search</h1>
      <form action="/search" style={{ margin: '16px 0', display: 'flex', gap: 8 }}>
        <input name="q" defaultValue={q} placeholder="Search articles" style={{ font: '16px var(--mono)', padding: 8, flex: 1, maxWidth: 480 }} />
        <button style={{ font: '700 14px var(--mono)', background: 'var(--teal)', color: 'var(--cream)', border: 0, padding: '8px 16px' }}>Search</button>
      </form>
      {q && !results.length && <p>No results for “{q}”.</p>}
      {results.map((a) => <ArticleRow key={a.id} a={a} />)}
    </>
  );
}
