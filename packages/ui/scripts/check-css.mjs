// Verifica que Tailwind genere las utilidades que usan los componentes a partir
// de los tokens de theme.css. Si un token cambia de nombre y un componente sigue
// usando el anterior, esta comprobación falla en la CI.
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../.check-out.css", import.meta.url), "utf8");

const escapeClass = (name) => name.replace(/[^a-zA-Z0-9_-]/g, (char) => `\\${char}`);

const classes = [
  "bg-accent",
  "bg-blue-100",
  "bg-blue-200",
  "bg-blue-300",
  "bg-danger-bg",
  "bg-disabled-bg",
  "bg-info-bg",
  "bg-neutral-bg",
  "bg-present-bg",
  "bg-success-bg",
  "bg-surface",
  "bg-warning-bg",
  "border-border",
  "border-danger-fg",
  "border-info-line",
  "border-line",
  "border-neutral-line",
  "border-accent-strong",
  "min-h-9",
  "min-h-12",
  "min-h-13",
  "min-h-19",
  "min-h-[var(--control-md)]",
  "p-[var(--card-padding)]",
  "rounded-md",
  "rounded-lg",
  "text-danger-fg",
  "text-disabled-fg",
  "text-ink-500",
  "text-ink-700",
  "text-ink-900",
  "text-on-accent",
  "text-present-fg",
  "text-warning-fg",
  "font-display",
];

const variables = [
  "--color-accent: #6db3ee",
  "--color-accent-strong: #2a7cc7",
  "--color-on-accent: #0a2540",
  "--control-md: 48px",
];

const missing = [
  ...classes
    .filter((name) => !css.includes(`.${escapeClass(name)}`))
    .map((name) => `clase .${name}`),
  ...variables.filter((text) => !css.includes(text)).map((text) => `variable ${text}`),
];

if (missing.length > 0) {
  console.error("Faltan en el CSS generado:\n- " + missing.join("\n- "));
  process.exit(1);
}

console.log(
  `CSS verificado: ${classes.length} utilidades y ${variables.length} variables presentes.`,
);
