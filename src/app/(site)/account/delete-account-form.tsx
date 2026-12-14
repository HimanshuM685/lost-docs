'use client';
import { useActionState, useState } from 'react';
import { deleteAccount } from '@/app/actions/profile';
import { SubmitButton } from '@/components/admin-submit';

export function DeleteAccountForm({ email }: { email: string }) {
  const [state, action] = useActionState(deleteAccount, undefined);
  // Controlled, so React's post-action form reset does not wipe what the user typed.
  const [typed, setTyped] = useState('');
  return (
    <form className="form" action={action}>
      <label htmlFor="del-email">Type <b>{email}</b> to confirm
        <input id="del-email" name="email" type="email" required autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
      </label>
      {state?.error && <p className="err" role="alert">{state.error}</p>}
      <SubmitButton className="btn" working="Deleting…" confirm="Delete your account and data for good? This cannot be undone.">Delete my account</SubmitButton>
    </form>
  );
}
