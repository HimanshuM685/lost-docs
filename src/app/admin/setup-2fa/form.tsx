'use client';
import { useActionState } from 'react';
import { confirmTotp } from '../actions';

export function SetupForm() {
  const [state, action, pending] = useActionState(confirmTotp, undefined);
  return (
    <form action={action}>
      <label>Code<input name="code" inputMode="numeric" autoComplete="one-time-code" required /></label>
      {state?.error && <p className="err">{state.error}</p>}
      <button disabled={pending}>Enable 2FA</button>
    </form>
  );
}
