'use client';

/** Last resort: replaces the root layout, so it brings its own <html> and no site styles. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', padding: 24 }}>
        <h1>Something went wrong</h1>
        <p>The site could not be loaded. Try again in a moment.</p>
        {error.digest && <p>Error ID: {error.digest}</p>}
        <button onClick={reset}>Try again</button>
      </body>
    </html>
  );
}
