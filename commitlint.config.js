export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      2,
      "always",
      ["portal", "console", "api", "ui", "schemas", "config", "infra", "ci", "docs", "deps"],
    ],
  },
};
