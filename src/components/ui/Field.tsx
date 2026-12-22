import type { ReactNode } from 'react';

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  required,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-[var(--nuna-espresso)]">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-stone-600">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-xs font-medium text-[var(--nuna-danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const inputClasses =
  'w-full rounded-lg border border-[var(--nuna-border)] bg-[#F6EFE6] px-3 py-2.5 text-sm text-[var(--nuna-espresso)] placeholder:text-stone-400';
