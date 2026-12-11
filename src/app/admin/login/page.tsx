'use client';
import { useActionState } from 'react';
import { login } from '../actions';

export default function Login() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <>
      <h1>Log in</h1>
      <form action={action}>
        <label>Email<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <label>2FA code (leave blank on first login)<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" /></label>
        {state?.error && <p className="err">{state.error}</p>}
        <button disabled={pending}>Log in</button>
      </form>
    </>
  );
}
