import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cx, focusRing } from "./cx";

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Etiqueta visible. Toda entrada la lleva. */
  label: string;
  /** Ayuda breve debajo del campo. */
  helper?: string;
  /** Mensaje de error. Se muestra con texto e ícono, no solo con color. */
  error?: string;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, helper, error, id, className, "aria-describedby": describedByProp, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = helper ? `${inputId}-helper` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [describedByProp, helperId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-[13.5px] font-semibold text-ink-700">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cx(
          "h-[46px] w-full rounded-md bg-surface px-3 text-[15px] text-ink-900",
          error ? "border-2 border-danger-fg" : "border border-border",
          focusRing,
          className,
        )}
        {...props}
      />
      {helper ? (
        <p id={helperId} className="text-[12.5px] text-ink-500">
          {helper}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          className="flex items-center gap-1.5 text-[12.5px] font-semibold text-danger-fg"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5M12 16h.01" />
          </svg>
          {error}
        </p>
      ) : null}
    </div>
  );
});
