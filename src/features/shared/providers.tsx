"use client";

/**
 * Everything the whole app shares, mounted once in the root layout: the
 * query client (the browser cache of API data), the tooltip timing and the
 * toast region.
 */
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

import { createQueryClient } from "./queries/query-client";
import { startScenarioFromUrl } from "./scenario";

let browserQueryClient: QueryClient | undefined;

/**
 * One query client per browser tab, kept across renders. On the server a
 * fresh one per render, so nothing is shared between requests. The first
 * time it is made in the browser, the scenario from the URL is started, so
 * no request can reach the default scenario first.
 */
function getQueryClient(): QueryClient {
  if (typeof window === "undefined") return createQueryClient();
  if (!browserQueryClient) {
    startScenarioFromUrl(window.location.search);
    browserQueryClient = createQueryClient();
  }
  return browserQueryClient;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster />
    </QueryClientProvider>
  );
}
