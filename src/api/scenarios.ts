/**
 * Demo controls for the mock backend: list its scenarios and switch to
 * one. They exist only in mock mode; with a real backend they refuse.
 * How a screen offers the choice (a URL parameter, a dev-only switcher) is
 * decided in Phase 5.
 */
import { ApiError } from "./errors";
import { currentMockScenarioId, selectMockScenario } from "./mock/mock-transport";
import { SCENARIOS, findScenario } from "./mock/scenarios";
import { scenarioListSchema, type Scenario } from "./schemas";
import { apiMode } from "./transport";

/** Every mock scenario: id, name and a one-line description. */
export function listScenarios(): Scenario[] {
  if (apiMode() !== "mock") return [];
  return scenarioListSchema.parse(
    SCENARIOS.map(({ id, name, description }) => ({ id, name, description })),
  );
}

/** Resets the mock to a scenario, with the clock back at Monday 08:04. */
export function selectScenario(id: string): void {
  if (apiMode() !== "mock") {
    throw new ApiError("invalid-request", "Scenarios exist only with the mock backend.");
  }
  if (!findScenario(id)) throw new ApiError("not-found", `There is no scenario "${id}".`);
  selectMockScenario(id);
}

/** The id of the running scenario, or null with a real backend. */
export function currentScenario(): string | null {
  return apiMode() === "mock" ? currentMockScenarioId() : null;
}
