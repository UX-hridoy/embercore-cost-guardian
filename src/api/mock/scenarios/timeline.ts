/**
 * The fixed moments every scenario is written against, relative to the
 * demo clock (data contract, section 0). All times are UTC.
 */
import { DEMO_START } from "../clock";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Monday 24 November 2025, 08:04: "now" when a scenario starts. */
export const NOW = DEMO_START;
/** Saturday 1 November 2025, 00:00: the start of the monthly budget period. */
export const PERIOD_START = Date.UTC(2025, 10, 1);
/** Sunday 23 November, 08:10: training-cluster-2's job ended (idleSince). */
export const JOB_ENDED = Date.UTC(2025, 10, 23, 8, 10);
/** Sunday 23 November, 08:12: the last API call, from maya@acme.ai. */
export const LAST_API_CALL = Date.UTC(2025, 10, 23, 8, 12);
/** Sunday 23 November, 10:10: two hours of agreeing signals later, the agent was sure. */
export const DETECTED = JOB_ENDED + 2 * HOUR;
/** Monday 24 November, 07:52: someone used eval-runner 12 minutes before now. */
export const EVAL_RUNNER_ACTIVE = NOW - 12 * MINUTE;

/** Minutes before now, as a moment. */
export const minutesAgo = (minutes: number) => NOW - minutes * MINUTE;
