'use client';
import { useActionState } from 'react';
import { deleteAccount } from '@/app/actions/profile';

export function DeleteAccountForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(deleteAccount, undefined);
  return (
    <form className="form" action={action} onSubmit={(e) => { if (!window.confirm('Delete your account and data for good? This cannot be undone.')) e.preventDefault(); }}>
      <label htmlFor="del-email">Type <b>{email}</b> to confirm
        <input id="del-email" name="email" type="email" required autoComplete="off" />
      </label>
      {state?.error && <p className="err" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending} aria-busy={pending}>{pending ? 'Deleting…' : 'Delete my account'}</button>
    </form>
  );
}
