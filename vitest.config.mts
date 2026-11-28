import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * Two kinds of test, run as two "projects":
 *
 * - unit:      components and logic, rendered in jsdom (a simulated browser).
 *              Fast. Run with `npm run test`.
 * - storybook: every Storybook story, opened in a real headless browser and
 *              checked for errors and accessibility problems.
 *              Run with `npm run test:stories`.
 */
export default defineConfig({
  resolve: {
    alias: { "@": path.join(rootDir, "src") },
  },
  test: {
    projects: [
      {
        extends: true,
        plugins: [react()],
        test: {
          name: "unit",
          environment: "jsdom",
          globals: true,
          setupFiles: ["./vitest.setup.ts"],
          include: ["src/**/*.test.{ts,tsx}", "tests/**/*.test.{ts,tsx}"],
          css: false,
        },
      },
      {
        extends: true,
        plugins: [storybookTest({ configDir: path.join(rootDir, ".storybook") })],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
