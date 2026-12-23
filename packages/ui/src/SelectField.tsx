import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { cx, focusRing } from "./cx";

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** Etiqueta visible. Toda entrada la lleva. */
  label: string;
  /** Ayuda breve debajo del campo. */
  helper?: string;
  /** Mensaje de error. Se muestra con texto e ícono, no solo con color. */
  error?: string;
}

/**
 * Lista desplegable nativa: el navegador y los lectores de pantalla ya saben
 * usarla, en teclado y en el celular. Las opciones van como `<option>`.
 */
export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { label, helper, error, id, className, children, "aria-describedby": describedByProp, ...props },
  ref,
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const helperId = helper ? `${selectId}-helper` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;
  const describedBy = [describedByProp, helperId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="text-[13.5px] font-semibold text-ink-700">
        {label}
      </label>
      <select
        ref={ref}
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cx(
          "h-[46px] w-full rounded-md bg-surface px-3 text-[15px] text-ink-900 disabled:cursor-not-allowed disabled:bg-disabled-bg disabled:text-disabled-fg",
          error ? "border-2 border-danger-fg" : "border border-border",
          focusRing,
          className,
        )}
        {...props}
      >
        {children}
      </select>
      {helper ? (
        <p id={helperId} className="text-[12.5px] text-ink-500">
          {helper}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-[12.5px] font-semibold text-danger-fg">
          {error}
        </p>
      ) : null}
    </div>
  );
});
