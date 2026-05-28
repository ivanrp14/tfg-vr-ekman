import type { ReactNode } from "react";

type Tone = "default" | "success" | "warning" | "danger" | "info";

const tones: Record<Tone, { dot: string; bg: string; text: string }> = {
  default: {
    dot: "bg-ink-muted",
    bg: "bg-surface-subtle border-line",
    text: "text-ink-soft",
  },
  success: {
    dot: "bg-emerald-400",
    bg: "bg-emerald-900/70 border-emerald-700",
    text: "text-emerald-100",
  },
  warning: {
    dot: "bg-amber-400",
    bg: "bg-amber-900/70 border-amber-700",
    text: "text-amber-100",
  },
  danger: {
    dot: "bg-rose-400",
    bg: "bg-rose-900/70 border-rose-700",
    text: "text-rose-100",
  },
  info: {
    dot: "bg-sky-400",
    bg: "bg-sky-900/70 border-sky-700",
    text: "text-sky-100",
  },
};

export function StatusPill({
  tone = "default",
  children,
  pulse = false,
}: {
  tone?: Tone;
  children: ReactNode;
  pulse?: boolean;
}) {
  const t = tones[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-tight ${t.bg} ${t.text}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {pulse && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${t.dot}`}
          />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${t.dot}`} />
      </span>
      {children}
    </span>
  );
}
