import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cx, focusRing } from "./cx";

export interface DayButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Día de la semana abreviado, por ejemplo `Mié`. */
  weekday: string;
  /** Número del día, por ejemplo `16`. */
  day: number;
  selected?: boolean;
  /** Sin turnos libres ese día. */
  unavailable?: boolean;
}

export const DayButton = forwardRef<HTMLButtonElement, DayButtonProps>(function DayButton(
  { weekday, day, selected = false, unavailable = false, disabled, className, ...props },
  ref,
) {
  const state = unavailable
    ? "cursor-not-allowed border-line bg-disabled-bg text-disabled-fg"
    : selected
      ? "border-2 border-accent-strong bg-blue-200 text-on-accent"
      : "border-border bg-surface text-ink-900 hover:bg-blue-100";

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={unavailable ? undefined : selected}
      disabled={unavailable || disabled}
      className={cx(
        "flex min-h-19 flex-col items-center gap-0.5 rounded-[14px] border p-2.5",
        focusRing,
        state,
        className,
      )}
      {...props}
    >
      <span className={cx("text-[13px]", selected ? "font-semibold" : "font-medium")}>
        {weekday}
      </span>
      <span className="font-display text-[22px] font-bold leading-tight">{day}</span>
      {unavailable ? <span className="text-[11.5px]">Sin turnos</span> : null}
    </button>
  );
});
