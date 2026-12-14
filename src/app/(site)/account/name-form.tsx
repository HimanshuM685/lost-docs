'use client';
import { useActionState } from 'react';
import { clearDisplayName, saveDisplayName } from '@/app/actions/profile';

/** `lockedUntil` is a pre-formatted date when a change is not allowed yet (30-day window), else null. */
export function NameForm({ current, google, custom, lockedUntil }: { current: string; google: string; custom: boolean; lockedUntil: string | null }) {
  const [state, action, pending] = useActionState(saveDisplayName, undefined);
  const [resetState, reset, resetting] = useActionState(clearDisplayName, undefined);
  return (
    <>
      <form className="form name-form" action={action}>
        <label htmlFor="display-name">Display name
          <input id="display-name" name="name" defaultValue={current} minLength={2} maxLength={40} required autoComplete="nickname" disabled={!!lockedUntil} />
        </label>
        <p className="meta">
          Shown on your comments and on articles you publish. 2 to 40 characters. You can change it once every 30 days.
          {lockedUntil ? <> You can change it again on <b>{lockedUntil}</b>.</> : null}
          {' '}Your Google name ({google}) is shown next to it as &ldquo;AKA&rdquo; on your public page.
        </p>
        {state?.error && <p className="err" role="alert">{state.error}</p>}
        {state?.ok && <p className="ok" role="status">Saved.</p>}
        <button className="btn primary" disabled={pending || !!lockedUntil}>{pending ? 'Saving…' : 'Save name'}</button>
      </form>
      {custom && (
        <form action={reset} className="form name-form">
          {resetState?.ok && <p className="ok" role="status">Back to your Google name.</p>}
          {resetState?.error && <p className="err" role="alert">{resetState.error}</p>}
          <button className="btn" disabled={resetting}>{resetting ? 'Working…' : `Use my Google name (${google})`}</button>
        </form>
      )}
    </>
  );
}
