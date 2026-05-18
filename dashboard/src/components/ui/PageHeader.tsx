import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  actions,
  eyebrow = "Vista",
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-4">
      <div className="min-w-0 max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-cyan-300">
          {eyebrow}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-white sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </header>
  );
}
