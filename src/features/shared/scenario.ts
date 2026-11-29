/**
 * Which demo scenario runs, and how it is chosen from the URL. A link with
 * `?scenario=load-error` opens straight into that state. Mock mode only.
 */
import { listScenarios } from "@/api";

import { startScenario } from "./api-clock";

/** The URL parameter that names the scenario. */
export const SCENARIO_PARAM = "scenario";

/** True when `id` names a scenario of the mock backend. */
export function isKnownScenario(id: string | null | undefined): id is string {
  return !!id && listScenarios().some((scenario) => scenario.id === id);
}

/**
 * Starts the scenario named in the URL, or the default one. Runs once, in
 * the browser, before the first request, so every screen reads the chosen
 * scenario from its very first load.
 *
 * The URL is listened to only where the scenario switcher is shown
 * (`demoToolsEnabled`, decision 77): scenarios are a demo tool. Anywhere
 * else the default scenario runs, whatever the address says.
 */
export function startScenarioFromUrl(search: string): void {
  const requested = demoToolsEnabled() ? new URLSearchParams(search).get(SCENARIO_PARAM) : null;
  const scenarios = listScenarios();
  if (scenarios.length === 0) return; // A real backend: there are no scenarios.
  const id = isKnownScenario(requested) ? requested : scenarios[0]?.id;
  if (id) startScenario(id);
}

/**
 * Whether the developer tools (the scenario switcher) are shown: always
 * while developing, and in a build only when `NEXT_PUBLIC_DEMO_TOOLS` is
 * "true", for a demo deployment.
 */
export function demoToolsEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_DEMO_TOOLS === "true";
}
