/**
 * A ready-made API over a fresh mock scenario with a hand-moved clock, for
 * tests (and later for stories). Nothing waits: latency is 0.
 */
import { createApiClient } from "../client";
import { hasBudgetLimit } from "../derive";
import type { Budget, BudgetWithLimit } from "../schemas";
import { createFakeClock, type ControllableClock } from "./clock";
import { createMockTransport } from "./mock-transport";
import { findScenario } from "./scenarios";
import type { MockState } from "./state";

/** An API client, the mock state behind it and the clock it reads. */
export type TestApi = {
  api: ReturnType<typeof createApiClient>;
  state: MockState;
  clock: ControllableClock;
};

/** Builds a test API over a scenario, starting at Monday 08:04. */
export function createTestApi(scenarioId = "monday-morning"): TestApi {
  const scenario = findScenario(scenarioId);
  if (!scenario) throw new Error(`Unknown scenario ${scenarioId}`);
  const state = scenario.build();
  const clock = createFakeClock(state.startedAt);
  const api = createApiClient(createMockTransport(state, clock, { latencyMs: 0 }));
  return { api, state, clock };
}

/** A budget known to have its limit set, for tests of the pace and share figures. */
export function withLimit(budget: Budget): BudgetWithLimit {
  if (!hasBudgetLimit(budget)) throw new Error("Expected a budget with a limit.");
  return budget;
}
