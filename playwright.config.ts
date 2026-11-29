import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end, accessibility and visual tests (Quality Gate, Phase 6).
 *
 * Playwright builds the app and starts its own production server on port
 * 3100, so it never touches the dev servers on 3000 (Next) and 6006
 * (Storybook). Chromium only for now.
 *
 * Run with `npm run test:e2e`. It is not part of `npm run check`: a
 * production build plus a browser run takes minutes.
 */
const PORT = 3100;

export default defineConfig({
  testDir: ".",
  testMatch: ["e2e/**/*.spec.ts", "tests/**/*.spec.ts"],
  outputDir: "tests/output/playwright",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : 4,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["json", { outputFile: "tests/output/results.json" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    viewport: { width: 1440, height: 900 },
    timezoneId: "UTC",
    locale: "en-GB",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    // `?scenario=` (how every test picks its demo state) only works in
    // development or with NEXT_PUBLIC_DEMO_TOOLS=true (decision 77). NEXT_PUBLIC_
    // values are baked in at build time, so both the build and the server get it.
    command: `NEXT_PUBLIC_DEMO_TOOLS=true npm run build && NEXT_PUBLIC_DEMO_TOOLS=true npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
