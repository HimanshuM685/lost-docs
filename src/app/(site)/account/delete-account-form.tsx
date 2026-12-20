'use client';
import { useActionState, useEffect, useRef, useState } from 'react';
import { requestDeletion } from '@/app/actions/profile';
import { signOutAndLeave } from '@/components/auth-link';
import { DELETE_PHRASE, emailMatches, phraseMatches } from '@/lib/account-state';

/** Danger-zone button plus a two-step popup: type the email, then the phrase. The server checks both again. */
export function DeleteAccountForm({ email }: { email: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [typedEmail, setTypedEmail] = useState('');
  const [phrase, setPhrase] = useState('');
  const [state, action, pending] = useActionState(requestDeletion, undefined);
  useEffect(() => { if (state?.ok) signOutAndLeave(); }, [state]);
  const open = () => { setStep(1); setTypedEmail(''); setPhrase(''); ref.current?.showModal(); };
  const close = () => ref.current?.close();
  const done = state?.ok;
  return (
    <>
      <button type="button" className="btn danger" onClick={open}>Delete account</button>
      <dialog ref={ref} className="username-dialog danger-dialog" aria-labelledby="del-h" onCancel={(e) => { if (pending || done) e.preventDefault(); }}>
        <h2 id="del-h">Delete your account</h2>
        {done ? <p role="status">Your account will be deleted in 14 days. Signing you out…</p> : (
          <form className="form" action={action}>
            {/* Both values are always submitted; step 1 only hides the second field. */}
            <input type="hidden" name="email" value={typedEmail} />
            {step === 1 ? (
              <>
                <p>Your profile and comments are hidden straight away. You have 14 days to sign in and restore the account; after that it is deleted for good.</p>
                <label htmlFor="del-email"><span>Type your email, <b>{email}</b>, to continue</span>
                  <input id="del-email" type="email" autoComplete="off" autoFocus value={typedEmail} onChange={(e) => setTypedEmail(e.target.value)} />
                </label>
                <div className="profile-actions">
                  <button type="button" className="btn danger" disabled={!emailMatches(typedEmail, email)} onClick={() => setStep(2)}>Continue</button>
                  <button type="button" className="btn" onClick={close}>Cancel</button>
                </div>
              </>
            ) : (
              <>
                <label htmlFor="del-phrase"><span>Type <b>{DELETE_PHRASE}</b> to confirm</span>
                  <input id="del-phrase" name="phrase" autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus value={phrase} onChange={(e) => setPhrase(e.target.value)} />
                </label>
                {state?.error && <p className="err" role="alert">{state.error}</p>}
                <div className="profile-actions">
                  <button className="btn danger solid" disabled={pending || !phraseMatches(phrase)}>{pending ? 'Deleting…' : 'Delete account'}</button>
                  <button type="button" className="btn" disabled={pending} onClick={() => setStep(1)}>Back</button>
                  <button type="button" className="btn" disabled={pending} onClick={close}>Cancel</button>
                </div>
              </>
            )}
          </form>
        )}
      </dialog>
    </>
  );
}
