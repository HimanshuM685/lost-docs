'use client';
import { useFormStatus } from 'react-dom';

/** Submit button that shows it is working. Must sit inside the <form> whose action it reflects. */
export function SubmitButton({ children, working = 'Working…', className = 'adm-btn', name, value, confirm, ref }: { ref?: React.Ref<HTMLButtonElement>; children: React.ReactNode; working?: string; className?: string; name?: string; value?: string; confirm?: string }) {
  const { pending: formPending, data } = useFormStatus();
  // With several submit buttons in one form, only the one that was clicked shows the spinner.
  const pending = formPending && (!name || data?.get(name) === (value ?? ''));
  return (
    <button ref={ref} className={className} name={name} value={value} disabled={formPending} aria-busy={pending}
      onClick={confirm ? (e) => { if (!window.confirm(confirm)) e.preventDefault(); } : undefined}>
      {pending && <span className="adm-spin" aria-hidden="true" />}
      {pending ? working : children}
    </button>
  );
}

/** Shown only while the surrounding form is running (the AI check can take 10 to 30 seconds). */
export function PendingNote({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return pending ? <p className="adm-pending" role="status">{children}</p> : null;
}
