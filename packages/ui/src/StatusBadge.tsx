import type { HTMLAttributes } from "react";
import { cx } from "./cx";

export type AppointmentStatus =
  "confirmed" | "present" | "attended" | "absent" | "cancelled" | "error";

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  confirmed: "Confirmado",
  present: "Presente",
  attended: "Atendido",
  absent: "Ausente",
  cancelled: "Cancelado",
  error: "Error",
};

const tones: Record<AppointmentStatus, string> = {
  confirmed: "border-info-line bg-info-bg text-info-fg",
  present: "border-present-line bg-present-bg text-present-fg",
  attended: "border-success-line bg-success-bg text-success-fg",
  absent: "border-warning-line bg-warning-bg text-warning-fg",
  cancelled: "border-neutral-line bg-neutral-bg text-neutral-fg",
  error: "border-danger-line bg-danger-bg text-danger-fg",
};

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  status: AppointmentStatus;
}

/** El estado siempre se muestra con su etiqueta de texto: el color nunca va solo. */
export function StatusBadge({ status, className, children, ...props }: StatusBadgeProps) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        tones[status],
        className,
      )}
      {...props}
    >
      {children ?? STATUS_LABELS[status]}
    </span>
  );
}
