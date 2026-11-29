/**
 * The one "now" for screens (data contract, section 0). With the mock
 * backend it is the mock's demo clock: Monday 24 Nov 2025 08:04 UTC plus
 * the real time since the scenario started. With a real backend it is the
 * real time. Screens never read the time any other way, so a countdown or
 * "Checked 40 s ago" agrees with the data.
 */
import { currentMockTime } from "./mock/mock-transport";
import { apiMode } from "./transport";

/** The current moment in milliseconds since 1970, on the data layer's clock. */
export function currentTime(): number {
  return apiMode() === "mock" ? currentMockTime() : Date.now();
}
