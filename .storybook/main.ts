import type { StorybookConfig } from "@storybook/nextjs-vite";

/**
 * Storybook is the component workshop: it shows one component at a time,
 * outside any page. Any file ending in `.stories.tsx` under `src/` appears
 * in it automatically.
 */
const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: [
    // Runs every story as a test in a real browser.
    "@storybook/addon-vitest",
    // Checks every story for accessibility problems.
    "@storybook/addon-a11y",
    // Generates a documentation page per component from its props.
    "@storybook/addon-docs",
  ],
  framework: "@storybook/nextjs-vite",
  staticDirs: ["../public"],
  // No usage data is sent to Storybook.
  core: { disableTelemetry: true },
  // Storybook is built with Vite, while the app is built with Turbopack.
  // Each needs its own Tailwind plugin; without this one, stories render
  // with no utility classes at all.
  async viteFinal(viteConfig) {
    const { default: tailwindcss } = await import("@tailwindcss/vite");
    viteConfig.plugins = [...(viteConfig.plugins ?? []), tailwindcss()];
    return viteConfig;
  },
};

export default config;
