/**
 * The Transport that talks to the in-browser mock backend. It keeps one
 * mock per browser tab: a reload starts the chosen scenario again, which
 * is what a demo wants.
 *
 * Responses are copied through JSON, as a network would, so nothing a
 * screen does to the data can reach the mock's memory.
 */
import type { Transport, TransportRequest, TransportResponse } from "../transport";
import { createDemoClock, type Clock } from "./clock";
import { DEFAULT_SCENARIO_ID, findScenario } from "./scenarios";
import { handle } from "./server";
import type { MockState } from "./state";

/** Options for a mock transport. */
export type MockTransportOptions = {
  /** Overrides the scenario's wait per request, in milliseconds. */
  latencyMs?: number;
};

const wait = (milliseconds: number) =>
  milliseconds > 0
    ? new Promise<void>((resolve) => setTimeout(resolve, milliseconds))
    : Promise.resolve();

/** A transport over a given state and clock. Tests build one with a fake clock. */
export function createMockTransport(
  state: MockState,
  clock: Clock,
  options: MockTransportOptions = {},
): Transport {
  return {
    async request(request: TransportRequest): Promise<TransportResponse> {
      await wait(options.latencyMs ?? state.latencyMs);
      // Copy the request too, so the mock never holds a screen's objects.
      const copy: TransportRequest = JSON.parse(JSON.stringify(request));
      const response = handle(state, clock, copy);
      return JSON.parse(JSON.stringify(response));
    },
  };
}

/** The tab's mock: its scenario, its memory and its clock. */
let current: { state: MockState; clock: Clock; transport: Transport } | null = null;

/** Unit tests never wait. */
const testLatency = () => (process.env.NODE_ENV === "test" ? 0 : undefined);

/** Starts a scenario afresh, with the clock back at the demo's start. */
function start(scenarioId: string) {
  const scenario = findScenario(scenarioId) ?? findScenario(DEFAULT_SCENARIO_ID);
  if (!scenario) throw new Error("The default mock scenario is missing.");
  const state = scenario.build();
  const clock = createDemoClock();
  current = {
    state,
    clock,
    transport: createMockTransport(state, clock, { latencyMs: testLatency() }),
  };
  return current;
}

/** The tab's mock transport, starting the default scenario on first use. */
export function getMockTransport(): Transport {
  return (current ?? start(DEFAULT_SCENARIO_ID)).transport;
}

/** Resets the tab's mock to a scenario. Check the id with `findScenario` first. */
export function selectMockScenario(scenarioId: string): void {
  start(scenarioId);
}

/** The current moment on the tab's mock clock, starting the default scenario on first use. */
export function currentMockTime(): number {
  return (current ?? start(DEFAULT_SCENARIO_ID)).clock.now();
}

/** The id of the running scenario. */
export function currentMockScenarioId(): string {
  return (current ?? start(DEFAULT_SCENARIO_ID)).state.scenarioId;
}
