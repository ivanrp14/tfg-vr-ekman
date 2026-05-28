import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type Tone = "default" | "primary" | "positive" | "warning" | "danger" | "info";

const toneAccent: Record<Tone, string> = {
  default: "",
  primary: "before:bg-ink-soft",
  positive: "before:bg-emerald-400",
  warning: "before:bg-amber-400",
  danger: "before:bg-rose-400",
  info: "before:bg-sky-400",
};

export function Card({
  title,
  subtitle,
  children,
  className = "",
  actions,
  icon: Icon,
  tone = "default",
  bodyClassName = "p-5",
}: {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  bodyClassName?: string;
}) {
  const hasStripe = tone !== "default";
  return (
    <section
      className={[
        "relative overflow-hidden rounded-2xl border border-line bg-surface shadow-card",
        hasStripe
          ? `before:absolute before:left-0 before:top-0 before:h-full before:w-[3px] ${toneAccent[tone]}`
          : "",
        className,
      ].join(" ")}
    >
      {(title || subtitle || actions || Icon) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex min-w-0 items-start gap-3">
            {Icon && (
              <span
                aria-hidden
                className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-muted text-ink"
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </span>
            )}
            <div className="min-w-0">
              {title && (
                <h2 className="text-base font-semibold tracking-tight text-ink">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="mt-1 max-w-3xl text-sm leading-6 text-ink-muted">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
