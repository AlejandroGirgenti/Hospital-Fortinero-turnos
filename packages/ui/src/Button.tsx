import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cx, focusRing } from "./cx";

export type ButtonVariant = "primary" | "secondary" | "quiet";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `primary`: una por pantalla. `secondary`: apoyo. `quiet`: acciones que no se destacan. */
  variant?: ButtonVariant;
  /** `sm` 36 px (solo filas de tabla), `md` 44 a 48 px según la densidad, `lg` 52 px. */
  size?: ButtonSize;
}

const base = cx(
  "inline-flex items-center justify-center gap-2 rounded-md border font-sans transition-colors",
  focusRing,
  "disabled:cursor-not-allowed disabled:border-line disabled:bg-disabled-bg disabled:font-semibold disabled:text-disabled-fg disabled:hover:bg-disabled-bg",
);

const variants: Record<ButtonVariant, string> = {
  primary: "border-transparent bg-accent font-bold text-on-accent hover:bg-blue-300",
  secondary: "border-border bg-surface font-semibold text-ink-900 hover:bg-blue-100",
  quiet: "border-line bg-surface font-semibold text-ink-500 hover:bg-ground",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-9 rounded-sm px-3.5 text-[13px]",
  md: "min-h-[var(--control-md)] px-6 text-[15px]",
  lg: "min-h-13 px-7 text-base",
};

/** Clases de un botón. Sirven para dar aspecto de botón a un `<Link>` sin anidar elementos. */
export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}): string {
  return cx(base, variants[variant], sizes[size], className);
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", type = "button", className, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClasses({ variant, size, className })}
      {...props}
    />
  );
});
