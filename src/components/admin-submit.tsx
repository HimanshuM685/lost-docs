'use client';
import { useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Spinner } from './spinner';

/** Submit button that shows it is working. Must sit inside the <form> whose action it reflects. */
export function SubmitButton({ children, working = 'Working…', className = 'adm-btn', name, value, confirm, ref }: { ref?: React.Ref<HTMLButtonElement>; children: React.ReactNode; working?: string; className?: string; name?: string; value?: string; confirm?: string }) {
  const { pending: formPending, data } = useFormStatus();
  const [clicked, setClicked] = useState(false);
  useEffect(() => { if (!formPending) setClicked(false); }, [formPending]);
  // Several submit buttons can share one form: only the one that was used spins. A click marks it; a named
  // button is also recognised by its value in the submitted data (covers requestSubmit(button) from a shortcut).
  const pending = formPending && (clicked || (!!name && data?.get(name) === (value ?? '')));
  return (
    <button ref={ref} className={className} name={name} value={value} disabled={formPending} aria-busy={pending}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) { e.preventDefault(); return; } setClicked(true); }}>
      {pending && <Spinner />}
      {pending ? working : children}
    </button>
  );
}

/** Shown only while the surrounding form is running (the AI check can take 10 to 30 seconds). */
export function PendingNote({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return pending ? <p className="adm-pending" role="status">{children}</p> : null;
}
