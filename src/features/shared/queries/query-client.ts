/**
 * The query client's defaults: how long data counts as fresh, how often
 * the dashboard refetches, and when a failed read is tried again.
 */
import { QueryClient } from "@tanstack/react-query";

import { isApiError } from "@/api";

/** Dashboard data is refetched every 60 seconds (Figma 01.1, Development note). */
export const REFRESH_MS = 60_000;

/**
 * A failed read is tried once more only when the network failed. Any other
 * error (a broken response, a refused rule) will fail the same way again.
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  return failureCount < 1 && isApiError(error, "network");
}

/** A new query client with the app's defaults. One per browser tab. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
        retryDelay: 500,
      },
    },
  });
}
