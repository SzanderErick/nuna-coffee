import type { ReactNode } from 'react';

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--nuna-border)] bg-[#F6EFE6] px-6 py-10 text-center">
      <p className="text-base font-semibold text-[var(--nuna-espresso)]">{title}</p>
      {description ? <p className="mt-1 text-sm text-stone-600">{description}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
