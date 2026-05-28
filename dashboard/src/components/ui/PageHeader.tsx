import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  meta,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
  meta?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-3xl">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-ink-muted">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-2 font-display text-[34px] font-medium leading-[1.05] tracking-tight text-ink sm:text-[42px]">
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-2xl text-[15px] leading-7 text-ink-muted">
            {description}
          </p>
        )}
        {meta && <div className="mt-4 flex flex-wrap gap-2">{meta}</div>}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </header>
  );
}
