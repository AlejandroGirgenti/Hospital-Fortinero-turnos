import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cx, focusRing } from "./cx";

export interface SlotButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Hora en formato visible, por ejemplo `10:30`. */
  time: string;
  selected?: boolean;
  /** Horario ocupado: se tacha y se deshabilita (no se distingue solo por color). */
  busy?: boolean;
}

export const SlotButton = forwardRef<HTMLButtonElement, SlotButtonProps>(function SlotButton(
  { time, selected = false, busy = false, disabled, className, ...props },
  ref,
) {
  const state = busy
    ? "cursor-not-allowed border-line bg-disabled-bg text-disabled-fg line-through"
    : selected
      ? "border-2 border-accent-strong bg-accent font-bold text-on-accent"
      : "border-border bg-surface font-semibold text-ink-900 hover:bg-blue-100";

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={busy ? undefined : selected}
      aria-label={busy ? `${time}, ocupado` : undefined}
      disabled={busy || disabled}
      className={cx("min-h-12 rounded-md border text-[15px]", focusRing, state, className)}
      {...props}
    >
      {time}
    </button>
  );
});
