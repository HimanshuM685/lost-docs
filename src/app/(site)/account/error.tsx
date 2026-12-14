'use client';

export default function AccountError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <>
      <h1>Profile unavailable</h1>
      <p className="err" role="alert">We could not load your profile. Try again in a moment.</p>
      {/* digest matches the line in Vercel runtime logs; the message itself stays server-side in production */}
      {error.digest && <p className="meta">Error ID: {error.digest}</p>}
      {process.env.NODE_ENV !== 'production' && <p className="meta">{error.message}</p>}
      <button className="btn" onClick={reset}>Try again</button>
    </>
  );
}
