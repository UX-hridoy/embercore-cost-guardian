/**
 * "Now", as the data layer sees it, and the one place a scenario is
 * started. Screens never call `Date.now()` for a figure; they read
 * `apiNow()` (or the `useNow()` hook, which ticks once a second).
 *
 * Why this exists: with the mock backend the demo runs on its own clock,
 * Monday 24 Nov 2025 08:04 UTC plus the real time since the scenario
 * started (decision 64). A countdown or "Checked 40 s ago" must use that
 * clock, not the computer's. The data layer exports it as `currentTime()`.
 */
import { currentScenario, currentTime, selectScenario } from "@/api";

/**
 * Starts a mock scenario afresh, with its clock back at Monday 08:04.
 * With a real backend there are no scenarios and nothing happens.
 */
export function startScenario(id: string): void {
  if (currentScenario() === null) return;
  selectScenario(id);
}

/** The current moment in milliseconds, on the data layer's clock. */
export function apiNow(): number {
  return currentTime();
}
