"use client";

import { PageError } from "@/features/shell/fallback-pages";

import { documentClassName } from "./fonts";
import "./globals.css";

/**
 * The last safety net: shown when the root layout itself breaks, so there
 * is no frame to draw into. It replaces the whole document, which is why
 * it brings its own `<html>`, `<body>`, styles and fonts.
 *
 * When the app has an error reporting service, send `error` to it here.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className={documentClassName}>
      <body className="bg-background flex min-h-full flex-col">
        <title>Something went wrong · Embercore</title>
        <main className="flex flex-1 flex-col justify-center">
          <h1 className="sr-only">Embercore</h1>
          <PageError onRetry={retry} />
        </main>
      </body>
    </html>
  );
}
