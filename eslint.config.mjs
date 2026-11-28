import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // Project rule: all server communication goes through src/api/.
  // Anywhere else, calling fetch is an error, so the rule cannot be
  // forgotten in a component or a feature.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/api/**"],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message: "Do not call fetch here. Request data through a function in src/api/.",
        },
      ],
    },
  },

  // Project rule: never render raw HTML that comes from data.
  {
    files: ["src/**/*.tsx"],
    rules: {
      "react/no-danger": "error",
    },
  },

  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Ours:
    "storybook-static/**",
    "coverage/**",
    "design/**",
  ]),
]);

export default eslintConfig;
