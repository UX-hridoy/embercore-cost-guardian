/**
 * The Transport is the one narrow door between the API client and a
 * backend. It looks like HTTP (a method, a path, a body) and knows nothing
 * about the contract: it moves raw JSON and reports failures as data.
 *
 * Today the backend behind the door is the in-browser mock. Setting
 * `NEXT_PUBLIC_API_MODE=http` (and `NEXT_PUBLIC_API_BASE_URL`) swaps in the
 * real fetch transport; nothing else changes.
 */
import { createHttpTransport } from "./http-transport";
import { getMockTransport } from "./mock/mock-transport";

/** The HTTP methods the API uses. */
export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT";

/** One request through the door. */
export type TransportRequest = {
  method: HttpMethod;
  /** Starts with "/": "/insights/ins_19c". Ids in it are already URL-encoded. */
  path: string;
  /** Query parameters, already turned into text. */
  query?: Record<string, string>;
  /** The JSON body of a mutation. */
  body?: unknown;
};

/** The body a backend sends with a failure. Read loosely; it may be missing. */
export type TransportErrorBody = {
  kind?: string;
  message?: string;
};

/**
 * What comes back. A transport never throws: a network failure is
 * `{ ok: false, status: 0 }`.
 */
export type TransportResponse =
  | { ok: true; status: number; data: unknown }
  | { ok: false; status: number; error: TransportErrorBody | null; detail?: string };

/** The door. */
export interface Transport {
  request(request: TransportRequest): Promise<TransportResponse>;
}

/** Which backend the app talks to. */
export type ApiMode = "mock" | "http";

/** The mode from the environment: "http" only when asked for, otherwise the mock. */
export function apiMode(): ApiMode {
  return process.env.NEXT_PUBLIC_API_MODE === "http" ? "http" : "mock";
}

let httpTransport: Transport | null = null;

/** The transport for the current mode. */
export function getTransport(): Transport {
  if (apiMode() === "mock") return getMockTransport();
  httpTransport ??= createHttpTransport(process.env.NEXT_PUBLIC_API_BASE_URL ?? "");
  return httpTransport;
}
