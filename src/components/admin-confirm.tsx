'use client';
/** Submit button that asks first. Used for every destructive owner action. */
export function ConfirmButton({ message, children, className = 'adm-btn danger', name, value }: { message: string; children: React.ReactNode; className?: string; name?: string; value?: string }) {
  return <button className={className} name={name} value={value} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>{children}</button>;
}
