import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type Tone = "default" | "primary" | "positive" | "warning" | "info";

const accentByTone: Record<Tone, string> = {
  default: "text-ink-muted",
  primary: "text-ink",
  positive: "text-emerald-300",
  warning: "text-amber-300",
  info: "text-sky-300",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  trend,
  tone = "default",
  className = "",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  trend?: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <div
      className={`relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:border-ink-soft/30 hover:shadow-elevated ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
          {label}
        </p>
        {Icon && (
          <span
            aria-hidden
            className={`grid h-8 w-8 place-items-center rounded-lg bg-surface-muted ${accentByTone[tone]}`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.75} />
          </span>
        )}
      </div>

      <div>
        <p className="font-display text-[44px] font-medium leading-none tracking-tight text-ink">
          {value}
        </p>
        {hint && (
          <p className="mt-2 text-xs leading-5 text-ink-muted">{hint}</p>
        )}
      </div>

      {trend && <div className="text-xs">{trend}</div>}
    </div>
  );
}
