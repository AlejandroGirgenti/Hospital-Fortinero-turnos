import js from "@eslint/js";
import boundaries from "eslint-plugin-boundaries";
import prettier from "eslint-config-prettier";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

const webApps = "apps/{portal,console}/src";
const TS_FILES = ["**/*.{ts,tsx,mts,cts}"];

/**
 * Quién puede importar a quién dentro de cada app web. Los ayudantes de prueba (`src/test`)
 * solo los pueden usar los archivos `*.test.*`: el código de producción nunca los importa.
 */
function elementTypes(extraAllowedFromProduction = []) {
  return {
    default: "disallow",
    rules: [
      { from: "entry", allow: ["app"] },
      { from: "app", allow: ["app", "feature", "shared", ...extraAllowedFromProduction] },
      {
        from: "feature",
        allow: [
          ["feature", { featureName: "${from.featureName}" }],
          "shared",
          ...extraAllowedFromProduction,
        ],
      },
      { from: "shared", allow: ["shared", ...extraAllowedFromProduction] },
      { from: "test", allow: ["app", "feature", "shared"] },
    ],
  };
}

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "**/.turbo/**",
      "**/coverage/**",
      "**/.check-out.css",
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked.map((config) => ({ ...config, files: TS_FILES })),
  {
    files: TS_FILES,
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: { globals: globals.node },
  },

  // Interfaz: accesibilidad y reglas de hooks.
  {
    files: ["apps/{portal,console}/**/*.{ts,tsx}", "packages/ui/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    languageOptions: { globals: globals.browser },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },
  {
    files: ["apps/{portal,console}/**/*.tsx", "packages/ui/**/*.tsx"],
    ...jsxA11y.flatConfigs.recommended,
  },

  // API: Nest inyecta dependencias con decoradores y metadatos de tipos.
  {
    files: ["apps/api/**/*.ts"],
    languageOptions: { globals: globals.node },
    rules: {
      // Los parámetros de constructor se importan como valor para que Nest los resuelva.
      "@typescript-eslint/consistent-type-imports": "off",
    },
  },

  // Arquitectura por funcionalidades: `app` -> `features` -> `shared`.
  // Una feature solo se importa a través de su `index.ts` y no depende de otras features.
  {
    files: [`${webApps}/**/*.{ts,tsx}`],
    plugins: { boundaries },
    settings: {
      "import/resolver": {
        typescript: {
          project: ["apps/portal/tsconfig.json", "apps/console/tsconfig.json"],
          noWarnOnMultipleProjects: true,
        },
      },
      "boundaries/elements": [
        { type: "app", pattern: "apps/*/src/app/**", mode: "full" },
        { type: "feature", pattern: "apps/*/src/features/*", capture: ["appName", "featureName"] },
        { type: "shared", pattern: "apps/*/src/shared/**", mode: "full" },
        { type: "test", pattern: "apps/*/src/test/**", mode: "full" },
        { type: "entry", pattern: "apps/*/src/*.{ts,tsx}", mode: "full" },
      ],
    },
    rules: {
      "boundaries/element-types": ["error", elementTypes()],
      "boundaries/entry-point": [
        "error",
        {
          default: "disallow",
          rules: [
            { target: "feature", allow: "index.{ts,tsx}" },
            { target: ["app", "shared", "test", "entry"], allow: "**" },
          ],
        },
      ],
    },
  },

  // Los archivos de prueba pueden usar los ayudantes de `src/test`.
  {
    files: [`${webApps}/**/*.test.{ts,tsx}`],
    rules: { "boundaries/element-types": ["error", elementTypes(["test"])] },
  },

  prettier,
);
