/**
 * Test helpers: render a screen or run a hook over a fresh mock scenario,
 * with the app's query defaults and a clock the test moves by hand.
 * Used only by tests.
 */
import { QueryClientProvider } from "@tanstack/react-query";
import { render, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";

import { createTestApi, type TestApi } from "@/api/mock/testing";

import { ActionWatchProvider } from "../review/action-watch";
import { DataLayerProvider } from "./data-layer";
import { createQueryClient } from "./queries/query-client";

/** A wrapper with a fresh query client and the test API of a scenario. */
export function dataLayerWrapper(scenarioId = "monday-morning", testApi?: TestApi) {
  const test = testApi ?? createTestApi(scenarioId);
  const queryClient = createQueryClient();
  const layer = { api: test.api, now: () => test.clock.now() };
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <DataLayerProvider value={layer}>
          <ActionWatchProvider>{children}</ActionWatchProvider>
        </DataLayerProvider>
      </QueryClientProvider>
    );
  }
  return { Wrapper, test, queryClient };
}

/** Renders `ui` over a scenario. */
export function renderWithData(ui: ReactNode, scenarioId = "monday-morning", testApi?: TestApi) {
  const { Wrapper, test, queryClient } = dataLayerWrapper(scenarioId, testApi);
  return { ...render(ui, { wrapper: Wrapper }), test, queryClient };
}

/** Runs a data hook over a scenario. */
export function renderDataHook<T>(hook: () => T, scenarioId = "monday-morning") {
  const { Wrapper, test, queryClient } = dataLayerWrapper(scenarioId);
  return { ...renderHook(hook, { wrapper: Wrapper }), test, queryClient };
}
