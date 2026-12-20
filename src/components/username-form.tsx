'use client';
import { useActionState, useEffect, useState } from 'react';
import { saveUsername } from '@/app/actions/profile';
import { USERNAME_MAX, USERNAME_MIN } from '@/lib/username';

/** Shared by the first-visit popup and the account page. `lockedUntil` is a pre-formatted date when a change is not allowed yet. */
export function UsernameForm({ current = '', lockedUntil = null, onSaved, children }: { current?: string; lockedUntil?: string | null; onSaved?: (username: string) => void; children?: React.ReactNode }) {
  // Controlled, so a refused name stays in the field: React resets uncontrolled fields after an action.
  const [value, setValue] = useState(current);
  const [state, action, pending] = useActionState(saveUsername, undefined);
  useEffect(() => { if (state?.ok) onSaved?.(value); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <form className="form name-form" action={action}>
      <label htmlFor="username">Username
        <input id="username" name="username" value={value} onChange={(e) => setValue(e.target.value.toLowerCase())} minLength={USERNAME_MIN} maxLength={USERNAME_MAX} required
          autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} disabled={!!lockedUntil} aria-describedby="username-help" />
      </label>
      <p className="meta" id="username-help">
        Your public page is /u/{value || 'username'}. {USERNAME_MIN} to {USERNAME_MAX} letters, numbers or underscores. You can change it once every 30 days.
        {lockedUntil ? <> You can change it again on <b>{lockedUntil}</b>.</> : null}
      </p>
      {state?.error && <p className="err" role="alert">{state.error}</p>}
      {state?.ok && <p className="ok" role="status">Saved.</p>}
      <div className="profile-actions">
        <button className="btn primary" disabled={pending || !!lockedUntil}>{pending ? 'Saving…' : 'Save username'}</button>
        {children}
      </div>
    </form>
  );
}
