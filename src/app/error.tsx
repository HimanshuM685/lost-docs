'use client';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="page">
      <h1 className="page-title">Something went wrong</h1>
      <p className="err" role="alert">This page could not be loaded. Try again in a moment.</p>
      {error.digest && <p className="meta">Error ID: {error.digest}</p>}
      <button className="btn" onClick={reset}>Try again</button>
    </main>
  );
}
