import type { LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const baseClassName =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold tracking-tight transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:pointer-events-none disabled:opacity-50";

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-sm",
};

const variants: Record<Variant, string> = {
  primary:
    "border border-ink-soft bg-ink-soft text-surface shadow-card hover:bg-ink hover:border-ink",
  secondary:
    "border border-line-strong bg-surface text-ink-soft hover:border-ink-soft/40 hover:bg-surface-subtle",
  ghost:
    "border border-transparent bg-transparent text-ink-soft hover:bg-surface-subtle hover:text-ink",
  danger:
    "border border-rose-200 bg-rose-950 text-rose-100 hover:border-rose-300 hover:bg-rose-900",
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  icon: Icon,
  iconRight: IconRight,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children?: ReactNode;
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
}) {
  return (
    <button
      className={`${baseClassName} ${sizes[size]} ${variants[variant]} ${className}`}
      type="button"
      {...props}
    >
      {Icon && <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />}
      {children}
      {IconRight && <IconRight className="h-4 w-4 shrink-0" strokeWidth={2} />}
    </button>
  );
}
