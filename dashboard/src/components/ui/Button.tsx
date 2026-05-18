import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const baseClassName =
  "inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-400/60 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary:
    "border border-cyan-300/40 bg-cyan-400 text-slate-950 hover:bg-cyan-300",
  secondary:
    "border border-slate-700 bg-slate-900/90 text-slate-100 hover:border-slate-600 hover:bg-slate-800",
  ghost:
    "border border-transparent bg-transparent text-slate-300 hover:border-slate-800 hover:bg-slate-900/80 hover:text-white",
  danger: "border border-rose-500/30 bg-rose-500/12 text-rose-100 hover:bg-rose-500/20",
};

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: Variant;
}) {
  return (
    <button
      className={`${baseClassName} ${variants[variant]} ${className}`}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
}
