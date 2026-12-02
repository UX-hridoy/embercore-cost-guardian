"use client";

import { PageError } from "@/features/shell/fallback-pages";

/**
 * Catches anything that breaks while a page renders. It replaces only the
 * page: the sidebar and header (the `(shell)` layout) stay. `retry` loads
 * and draws the page again. Error files must run in the browser.
 *
 * When the app has an error reporting service, send `error` to it here.
 */
export default function ShellError({ retry }: { error: unknown; retry: () => void }) {
  return <PageError onRetry={retry} />;
}
