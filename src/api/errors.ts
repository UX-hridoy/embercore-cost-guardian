/**
 * The one error type the API layer throws. A screen only ever has to ask
 * "which kind?" and can show `message` to a person as it is.
 */

/**
 * What went wrong, in categories a screen can act on:
 *
 * - `network`: the request did not reach the backend (offline, timeout).
 * - `invalid-response`: the backend answered with data that does not match
 *   the contract. The data is never passed on.
 * - `invalid-request`: what the screen asked for is not valid (a form value
 *   out of range). Checked before anything is sent.
 * - `not-found`: the item does not exist (any more).
 * - `conflict`: someone or something got there first (a second approval).
 * - `blocked-by-rule`: the agent's rules refuse it (stale data, protected).
 * - `server`: the backend failed.
 */
export type ApiErrorKind =
  | "network"
  | "invalid-response"
  | "invalid-request"
  | "not-found"
  | "conflict"
  | "blocked-by-rule"
  | "server";

/** Every kind, in a stable order. */
export const API_ERROR_KINDS: readonly ApiErrorKind[] = [
  "network",
  "invalid-response",
  "invalid-request",
  "not-found",
  "conflict",
  "blocked-by-rule",
  "server",
];

/** Words for a person when the backend gave none. */
const fallbackMessages: Record<ApiErrorKind, string> = {
  network: "Couldn’t reach Embercore. Check your connection and try again.",
  "invalid-response": "Embercore sent data we couldn’t read. Nothing was shown.",
  "invalid-request": "That request isn’t valid.",
  "not-found": "This item no longer exists.",
  conflict: "Someone changed this first. Refresh to see the latest.",
  "blocked-by-rule": "Guardian’s rules don’t allow this right now.",
  server: "Embercore had a problem. Try again in a moment.",
};

/** An API failure with a kind, a message for people and a detail for developers. */
export class ApiError extends Error {
  /** The category, for deciding what the screen does. */
  readonly kind: ApiErrorKind;
  /** Developer detail (a status code, the schema issues). Never shown to a person. */
  readonly detail: string | undefined;

  constructor(kind: ApiErrorKind, message?: string, detail?: string) {
    super(message ?? fallbackMessages[kind]);
    this.name = "ApiError";
    this.kind = kind;
    this.detail = detail;
  }
}

/** True when `value` is an `ApiError`, optionally of one kind. */
export function isApiError(value: unknown, kind?: ApiErrorKind): value is ApiError {
  return value instanceof ApiError && (kind === undefined || value.kind === kind);
}

/** The error kind that matches an HTTP status code. */
export function kindFromStatus(status: number): ApiErrorKind {
  if (status === 0) return "network";
  if (status === 400) return "invalid-request";
  if (status === 404) return "not-found";
  if (status === 409) return "conflict";
  if (status === 422) return "blocked-by-rule";
  return "server";
}

/** The HTTP status code a mock or real backend uses for a kind. */
export function statusFromKind(kind: ApiErrorKind): number {
  switch (kind) {
    case "network":
      return 0;
    case "invalid-request":
      return 400;
    case "not-found":
      return 404;
    case "conflict":
      return 409;
    case "blocked-by-rule":
      return 422;
    case "invalid-response":
    case "server":
      return 500;
  }
}
