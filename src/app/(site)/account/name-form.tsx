'use client';
import { useActionState } from 'react';
import { saveDisplayName } from '@/app/actions/profile';

export function NameForm({ current }: { current: string }) {
  const [state, action, pending] = useActionState(saveDisplayName, undefined);
  return (
    <form className="form name-form" action={action}>
      <label htmlFor="display-name">Display name
        <input id="display-name" name="name" defaultValue={current} minLength={2} maxLength={40} required autoComplete="nickname" />
      </label>
      <p className="meta">Shown on your comments and on articles you publish. 2 to 40 characters.</p>
      {state?.error && <p className="err" role="alert">{state.error}</p>}
      {state?.ok && <p className="ok" role="status">Saved.</p>}
      <button className="btn primary" disabled={pending}>Save name</button>
    </form>
  );
}
