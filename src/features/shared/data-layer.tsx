"use client";

/**
 * Which API and which clock the screens use. In the app this is always the
 * real `api` from `src/api/` and the data layer's clock; tests hand in a
 * test API over a fresh scenario with a clock they move by hand
 * (`createTestApi` in `src/api/mock/testing.ts`).
 *
 * Every data hook reads the API from here, never by importing it directly,
 * so a test can run the real hooks against a known scenario.
 */
import { createContext, useContext, type ReactNode } from "react";

import { api, type ApiClient } from "@/api";

import { apiNow } from "./api-clock";

export type DataLayer = {
  /** The API functions of the data contract. */
  api: ApiClient;
  /** The current moment in milliseconds, on the data layer's clock. */
  now: () => number;
};

const DataLayerContext = createContext<DataLayer>({ api, now: apiNow });

/** Hands a different API and clock to everything inside, for tests. */
export function DataLayerProvider({ value, children }: { value: DataLayer; children: ReactNode }) {
  return <DataLayerContext.Provider value={value}>{children}</DataLayerContext.Provider>;
}

/** The API and clock the screens use. */
export function useDataLayer(): DataLayer {
  return useContext(DataLayerContext);
}
