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
    <div className="flex flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-slate-700 bg-slate-950/30 px-6 py-12 text-center">
      <p className="text-base font-semibold text-slate-200">{title}</p>
      {hint && <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">{hint}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
