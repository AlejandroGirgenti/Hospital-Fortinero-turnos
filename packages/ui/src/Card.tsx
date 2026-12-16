import type { HTMLAttributes } from "react";
import { cx } from "./cx";

/** Tarjeta base. El relleno sigue la densidad de la app (`--card-padding`). */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx("rounded-lg border border-line bg-surface p-[var(--card-padding)]", className)}
      {...props}
    />
  );
}
