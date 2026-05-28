import type { ReactNode } from "react";

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface-subtle px-6 py-12 text-center">
      <p className="text-base font-semibold text-ink">{title}</p>
      {hint && (
        <p className="mt-2 max-w-md text-sm leading-6 text-ink-muted">{hint}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
