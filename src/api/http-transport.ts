/**
 * The real transport: plain `fetch` to a backend. Written now so the swap
 * is one setting; unused until a backend exists.
 *
 * Security: it sends no tokens, keys or secrets. The session travels in a
 * cookie the browser manages (`credentials: "include"`), so nothing secret
 * lives in client code.
 */
import type {
  Transport,
  TransportErrorBody,
  TransportRequest,
  TransportResponse,
} from "./transport";

/** How long a request may take before it counts as a network failure. */
const TIMEOUT_MS = 15_000;

/** Builds the full URL from the base, the path and the query. */
export function buildUrl(baseUrl: string, request: TransportRequest): string {
  const base = baseUrl.replace(/\/+$/, "");
  const query = new URLSearchParams(request.query ?? {}).toString();
  return `${base}${request.path}${query ? `?${query}` : ""}`;
}

/** Reads a failure body if it is JSON with the expected fields; null otherwise. */
function readErrorBody(value: unknown): TransportErrorBody | null {
  if (typeof value !== "object" || value === null || !("error" in value)) return null;
  const error = (value as { error: unknown }).error;
  if (typeof error !== "object" || error === null) return null;
  const { kind, message } = error as Record<string, unknown>;
  return {
    kind: typeof kind === "string" ? kind : undefined,
    message: typeof message === "string" ? message : undefined,
  };
}

/** A transport that calls a real backend at `baseUrl`. */
export function createHttpTransport(baseUrl: string): Transport {
  return {
    async request(request): Promise<TransportResponse> {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        const response = await fetch(buildUrl(baseUrl, request), {
          method: request.method,
          headers: {
            Accept: "application/json",
            ...(request.body === undefined ? {} : { "Content-Type": "application/json" }),
          },
          body: request.body === undefined ? undefined : JSON.stringify(request.body),
          credentials: "include",
          signal: controller.signal,
        });
        const data: unknown = await response.json().catch(() => undefined);
        if (response.ok) return { ok: true, status: response.status, data };
        return {
          ok: false,
          status: response.status,
          error: readErrorBody(data),
          detail: `HTTP ${response.status} ${request.method} ${request.path}`,
        };
      } catch (cause) {
        return {
          ok: false,
          status: 0,
          error: null,
          detail: cause instanceof Error ? cause.message : "Request failed",
        };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
