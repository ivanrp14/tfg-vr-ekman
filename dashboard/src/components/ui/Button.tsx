import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary:
    "bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500/80 shadow-sm disabled:opacity-50",
  secondary:
    "bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 disabled:opacity-50",
  ghost: "bg-transparent hover:bg-slate-800/80 text-slate-200 border border-transparent",
  danger: "bg-rose-900/80 hover:bg-rose-800 text-rose-50 border border-rose-700 disabled:opacity-50",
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
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
