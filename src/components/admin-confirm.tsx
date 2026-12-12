'use client';
import { SubmitButton } from './admin-submit';

/** Submit button that asks first and then shows progress. Used for every destructive owner action. */
export function ConfirmButton({ message, children, className = 'adm-btn danger', name, value }: { message: string; children: React.ReactNode; className?: string; name?: string; value?: string }) {
  return <SubmitButton confirm={message} className={className} name={name} value={value}>{children}</SubmitButton>;
}
