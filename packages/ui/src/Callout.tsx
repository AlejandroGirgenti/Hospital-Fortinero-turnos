import type { HTMLAttributes } from "react";
import { cx } from "./cx";

export type CalloutTone = "info" | "warning" | "danger";

const tones: Record<CalloutTone, string> = {
  info: "bg-info-bg text-info-fg",
  warning: "bg-warning-bg text-warning-fg",
  danger: "bg-danger-bg text-danger-fg",
};

export interface CalloutProps extends HTMLAttributes<HTMLDivElement> {
  tone?: CalloutTone;
}

/**
 * Aviso con ícono y texto. Una acción deshabilitada se acompaña siempre de un
 * aviso que explique el motivo y qué hacer (por ejemplo, comunicarse con recepción).
 */
export function Callout({ tone = "info", className, children, ...props }: CalloutProps) {
  return (
    <div
      role={tone === "danger" ? "alert" : "note"}
      className={cx(
        "flex gap-3 rounded-[14px] px-4 py-3.5 text-[13.5px] leading-relaxed",
        tones[tone],
        className,
      )}
      {...props}
    >
      <svg
        className="mt-0.5 shrink-0"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d={tone === "danger" ? "M12 7.5v5M12 16h.01" : "M12 11v5M12 8h.01"} />
      </svg>
      <div>{children}</div>
    </div>
  );
}
