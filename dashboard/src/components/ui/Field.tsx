import { forwardRef, type ChangeEvent, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";

export const fieldClassName =
  "mt-1 block h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none transition appearance-none placeholder:text-ink-muted/60 focus:border-ink-soft/50 focus:bg-surface focus:ring-2 focus:ring-ink/15 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted";

export const labelClassName =
  "block text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted";

export function FieldLabel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <span className={`${labelClassName} ${className}`}>{children}</span>;
}

type BaseInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & {
  label?: ReactNode;
  className?: string;
  wrapperClassName?: string;
  hint?: ReactNode;
};

export const TextInput = forwardRef<HTMLInputElement, BaseInputProps>(
  function TextInput(
    { label, className = "", wrapperClassName = "", hint, id, ...props },
    ref,
  ) {
    return (
      <label className={`block ${wrapperClassName}`} htmlFor={id}>
        {label && <FieldLabel>{label}</FieldLabel>}
        <input
          ref={ref}
          id={id}
          className={`${fieldClassName} ${className}`}
          {...props}
        />
        {hint && (
          <p className="mt-1 text-[11px] leading-4 text-ink-muted">{hint}</p>
        )}
      </label>
    );
  },
);

type NumberInputProps = Omit<BaseInputProps, "onChange" | "type" | "value"> & {
  value: string;
  onValueChange: (value: string) => void;
  allowDecimal?: boolean;
};

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  function NumberInput(
    {
      label,
      className = "",
      wrapperClassName = "",
      hint,
      id,
      value,
      onValueChange,
      allowDecimal = false,
      inputMode,
      ...props
    },
    ref,
  ) {
    function handleChange(event: ChangeEvent<HTMLInputElement>) {
      const raw = event.target.value;
      const pattern = allowDecimal ? /[^0-9.,-]/g : /[^0-9]/g;
      const cleaned = raw.replace(pattern, "");
      onValueChange(cleaned);
    }
    return (
      <label className={`block ${wrapperClassName}`} htmlFor={id}>
        {label && <FieldLabel>{label}</FieldLabel>}
        <input
          ref={ref}
          id={id}
          className={`${fieldClassName} tabular-nums ${className}`}
          inputMode={inputMode ?? (allowDecimal ? "decimal" : "numeric")}
          type="text"
          autoComplete="off"
          value={value}
          onChange={handleChange}
          {...props}
        />
        {hint && (
          <p className="mt-1 text-[11px] leading-4 text-ink-muted">{hint}</p>
        )}
      </label>
    );
  },
);

type SelectFieldProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "className"> & {
  label?: ReactNode;
  className?: string;
  wrapperClassName?: string;
  hint?: ReactNode;
  children: ReactNode;
};

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(
  function SelectField(
    {
      label,
      className = "",
      wrapperClassName = "",
      hint,
      id,
      children,
      ...props
    },
    ref,
  ) {
    return (
      <label className={`block ${wrapperClassName}`} htmlFor={id}>
        {label && <FieldLabel>{label}</FieldLabel>}
        <select
          ref={ref}
          id={id}
          className={`${fieldClassName} pr-9 [background-image:url('data:image/svg+xml;utf8,<svg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2212%22%20height=%2212%22%20viewBox=%220%200%2024%2024%22%20fill=%22none%22%20stroke=%22%236B7280%22%20stroke-width=%222%22%20stroke-linecap=%22round%22%20stroke-linejoin=%22round%22><polyline%20points=%226%209%2012%2015%2018%209%22/></svg>')] [background-repeat:no-repeat] [background-position:right_0.65rem_center] ${className}`}
          {...props}
        >
          {children}
        </select>
        {hint && (
          <p className="mt-1 text-[11px] leading-4 text-ink-muted">{hint}</p>
        )}
      </label>
    );
  },
);
