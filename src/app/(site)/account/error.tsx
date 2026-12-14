'use client';

export default function AccountError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <>
      <h1>Profile unavailable</h1>
      <p className="err" role="alert">We could not load your profile. Try again in a moment.</p>
      <button className="btn" onClick={reset}>Try again</button>
    </>
  );
}
