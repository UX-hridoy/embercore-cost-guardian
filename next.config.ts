import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Where the real API lives, when the app talks to one
 * (`NEXT_PUBLIC_API_MODE=http`): its origin is allowed for requests. In
 * mock mode everything stays on this site.
 */
function apiOrigin(): string | null {
  if (process.env.NEXT_PUBLIC_API_MODE !== "http") return null;
  try {
    return new URL(process.env.NEXT_PUBLIC_API_BASE_URL ?? "").origin;
  } catch {
    return null; // A relative base URL is this site itself.
  }
}

/**
 * The Content Security Policy (security review S1): which sources the
 * browser may load anything from. Everything comes from this site.
 *
 * Without nonces, as the bundled Next.js guide describes for apps that do
 * not need them (`docs/01-app/02-guides/content-security-policy.md`). A
 * nonce must be new on every request, which turns every page into a
 * per-request render and gives up the prerendered shells of
 * `cacheComponents`. This app loads no third-party script and never
 * renders HTML from data (ESLint forbids it), so allowing Next's own
 * inline scripts costs little. Revisit with a nonce in `proxy.ts` when
 * the app handles real customer data.
 *
 * - `'unsafe-eval'` only while developing: React uses it for its error stacks.
 * - `'unsafe-inline'` styles: the UI library positions menus and the
 *   toast with inline styles.
 * - `frame-ancestors 'none'`: no other site can show the app in a frame.
 */
function contentSecurityPolicy(): string {
  const api = apiOrigin();
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self'${api ? ` ${api}` : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy() },
  // The browser must not guess a file's type: a text file is never run as a script.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites see only our origin, never a full address with a finding id.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  /** Do not announce the framework (`X-Powered-By: Next.js`) to every visitor. */
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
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
