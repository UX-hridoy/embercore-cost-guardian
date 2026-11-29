import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  /**
   * The app opens on the Cost Guardian dashboard (decision 69). A config
   * redirect runs before any page renders, and Next passes the query
   * through, so `/?scenario=budget-day` opens `/cost-guardian?scenario=budget-day`.
   * Temporary (307), so browsers do not remember it. Keep the destination
   * in step with `COST_GUARDIAN_PATH` in `src/features/shell/nav-items.ts`.
   */
  async redirects() {
    return [{ source: "/", destination: "/cost-guardian", permanent: false }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
